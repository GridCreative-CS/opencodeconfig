# Spark Model Installation Instructions

Launch the vLLM OpenAI-compatible servers on the Spark. Two instances: the 35B on host port **8000** (provider `localllm` in `opencode/opencode.json`) and the 27B on host port **8001** (provider `localllm27b`). Run either alone or both together — see [Running both at once](#running-both-at-once).

ssh into the machine:
`ssh dcs@192.168.0.5`

## Docker image

Per [NVIDIA's model card](https://huggingface.co/nvidia/Qwen3.6-35B-A3B-NVFP4), use the vLLM nightly image:

```bash
docker pull vllm/vllm-openai:nightly
```

The run commands below reference `vllm/vllm-openai:nightly` directly — no sha needed. `docker run` uses the local copy of the tag, so the running setup only changes when you explicitly re-pull.

> **Pinning by digest (optional):** `nightly` is a moving tag — a re-pull replaces it with that day's build. To make a run command immune to that, reference the image by its digest instead: `docker pull` prints it (`Digest: sha256:…`), or read it any time with `docker inspect --format '{{index .RepoDigests 0}}' vllm/vllm-openai:nightly`, and substitute `vllm/vllm-openai@sha256:…` for `:nightly` in the run command. For the record, this setup was validated on digest `sha256:7feb2a09…cbca6` = the 2026-06-29 nightly (vLLM commit `4559c43a`).

## Choosing and downloading models

The run commands use `HF_HUB_OFFLINE=1`, so downloading weights is its own explicit step. Connect the Spark to the internet, then:

```bash
export HF_TOKEN="your_hf_access_token"   # from https://huggingface.co/settings/tokens
hf download <org>/<model>                # e.g. hf download nvidia/Qwen3.6-27B-NVFP4
```

The weights land in `~/.cache/huggingface`, which the run commands mount into the container.

When picking a model:

- **Read the model card first, and prefer an NVIDIA-published version** (`nvidia/…-NVFP4`) when one exists — it ships with serving instructions validated on NVIDIA hardware; the run commands in this file are seeded from those.
- **Weight-memory rule of thumb:** unquantized (bf16) is ~2 GB per billion parameters — a 27B model is ~54 GB of weights. A 4-bit quantization cuts that to ~0.5 GB per billion: a 30B model lands at 15 GB *and change* (the change = quantization scales plus embeddings/some layers kept in higher precision). 4-bit costs a little quality, but **NVFP4 is a very good 4-bit scheme** — the degradation is small.
- **Weights aren't the whole memory budget:** long contexts claim their own big chunk as KV cache — e.g. one full 262144-token sequence is ~8 GB on the 27B (see its KV sizing bullet below). A model that "fits easily" by weights can still get tight once real sessions grow; that's what `--gpu-memory-utilization` reserves room for.
- **MoE (mixture-of-experts) models are ideal for the Spark:** decode speed is bound by the ~273 GB/s unified-memory bandwidth, because every generated token re-reads the model's active weights. A dense 27B re-reads all ~14 GB (NVFP4) per token; the 35B-A3B MoE re-reads only its ~3B active parameters (~2 GB) — so it decodes several times faster despite being the "bigger" model.

## nvidia/Qwen3.6-35B-A3B-NVFP4 (MoE)

```bash
docker run -d --name vllm-qw36-35b \
  --restart unless-stopped \
  --gpus all --ipc=host \
  -e HF_HUB_OFFLINE=1 \
  -p 8000:8000 \
  -v ~/.cache/huggingface:/root/.cache/huggingface \
  vllm/vllm-openai:nightly \
  nvidia/Qwen3.6-35B-A3B-NVFP4 \
  --host 0.0.0.0 \
  --port 8000 \
  --tensor-parallel-size 1 \
  --trust-remote-code \
  --kv-cache-dtype fp8 \
  --attention-backend flashinfer \
  --moe-backend marlin \
  --gpu-memory-utilization 0.4 \
  --max-model-len 262144 \
  --max-num-seqs 4 \
  --max-num-batched-tokens 8192 \
  --enable-chunked-prefill \
  --async-scheduling \
  --enable-prefix-caching \
  --speculative-config '{"method":"mtp","num_speculative_tokens":3,"moe_backend":"triton"}' \
  --load-format fastsafetensors \
  --reasoning-parser qwen3 \
  --tool-call-parser qwen3_xml \
  --enable-auto-tool-choice
```

## nvidia/Qwen3.6-27B-NVFP4 (dense)

```bash
docker run -d --name vllm-qw36-27b \
  --restart unless-stopped \
  --gpus all --ipc=host \
  -e HF_HUB_OFFLINE=1 \
  -p 8001:8001 \
  -v ~/.cache/huggingface:/root/.cache/huggingface \
  vllm/vllm-openai:nightly \
  nvidia/Qwen3.6-27B-NVFP4 \
  --host 0.0.0.0 \
  --port 8001 \
  --tensor-parallel-size 1 \
  --trust-remote-code \
  --kv-cache-dtype fp8 \
  --attention-backend flashinfer \
  --gpu-memory-utilization 0.4 \
  --max-model-len 262144 \
  --max-num-seqs 4 \
  --max-num-batched-tokens 8192 \
  --enable-chunked-prefill \
  --async-scheduling \
  --enable-prefix-caching \
  --load-format fastsafetensors \
  --reasoning-parser qwen3 \
  --tool-call-parser qwen3_xml \
  --enable-auto-tool-choice
```

Same image and flags as the 35B, with these differences:

- **No `--moe-backend marlin`** — dense model, there are no MoE layers.
- **No `--speculative-config`** — this checkpoint ships no MTP weights, so MTP speculative decoding isn't available (NVIDIA's card omits it too).
- **KV cache is ~4× heavier per token** — 16 full-attention layers (of 64; hybrid 3:1 Gated DeltaNet) × 4 KV heads × head-dim 256 ≈ 32 KB/token at fp8, so a full 262144-token sequence ≈ 8 GB. At `--gpu-memory-utilization 0.4` expect roughly a ~850K-token pool ≈ **~3× concurrency at full 256K context** (vs 13.5× on the 35B) — still ample for single-session use; raise to `0.5` if you want all 4 seqs at full context. Verify after boot: `curl -s localhost:8001/metrics | grep kvcache_max_concurrency`.
- **First launch:** weights must already be in the HF cache (`HF_HUB_OFFLINE=1`) — run `hf download nvidia/Qwen3.6-27B-NVFP4` once beforehand (see [Choosing and downloading models](#choosing-and-downloading-models)).
- **Port 8001 end to end:** `--port 8001` and `-p 8001:8001` — the 27B serves on 8001 everywhere, matching the `localllm27b` provider.

## Running both at once

The 128 GB unified memory fits both: each instance is capped at its `--gpu-memory-utilization` × 128 GB, so 0.4 + 0.4 ≈ 102 GB total, leaving ~26 GB for the OS. To run them side by side:

- **No edits needed** — the commands above already publish distinct host ports (35B → 8000, 27B → 8001); launch them as written.
- **Start them sequentially when launching manually** — wait for `Application startup complete` before launching the second, so the startup memory profiling of one doesn't race the other's allocation. (After a reboot the restart policy starts both together — see [Surviving reboots and power loss](#surviving-reboots-and-power-loss).)
- **They share the GPU** — an idle model costs only memory, but when both decode at the same time they split compute and the ~273 GB/s memory bandwidth, so each slows down. For single-user use (one model active at a time) this is a non-issue.
- **Keep the utilization sum ≤ ~0.8** — the OS lives in the same memory pool.
- **Optional rebalance:** the 35B doesn't need its 13.5× headroom. `0.35` for the 35B (still ≈10× at 256K) and `0.45` for the 27B (≈4× at 256K, fully covering `--max-num-seqs 4`) spends the same 102 GB better.

## Surviving reboots and power loss

Both run commands carry `--restart unless-stopped`, so after a power cut (or any reboot) the Docker daemon brings the containers back up automatically once the machine boots. Notes:

- **Why `unless-stopped`, not `always`:** a container you manually `docker stop`ped stays stopped across reboots — "only the 35B this week" survives a power cycle. `always` would resurrect the stopped one too.
- **Retrofit running containers without recreating them:** `docker update --restart unless-stopped vllm-qw36-35b vllm-qw36-27b`.
- **The Docker daemon itself must be boot-enabled** — default on DGX OS; verify with `systemctl is-enabled docker`.
- **No network needed at boot:** `HF_HUB_OFFLINE=1` plus the mounted HF cache means weights load from disk.
- **Joint boots can undersize the KV pools slightly:** after a reboot both containers start concurrently. That can't over-commit memory — each cap is `--gpu-memory-utilization` × *total* memory, and 0.4 + 0.4 fits — but each instance measures *free* memory while the other is still loading, so one may end up with a smaller-than-nominal KV pool. If `kvcache_max_concurrency` looks low after a power cycle, `docker restart` one container at a time.

## Flag reference

Documents the 35B command; all shared flags apply to the 27B unchanged.

- **`--restart unless-stopped`** — auto-start on boot after a reboot/power loss; a manual `docker stop` still sticks (see [Surviving reboots and power loss](#surviving-reboots-and-power-loss))
- **`--gpus all --ipc=host`** — expose all GPUs; share host IPC namespace (needed for NCCL/tensor-parallel shared memory)
- **`-e HF_HUB_OFFLINE=1`** — don't hit the Hugging Face Hub at startup; use only the local cache
- **`-p 8000:8000` / `-p 8001:8001`** — publish the OpenAI-compatible API; 8000 = 35B, 8001 = 27B (`--port` sets the matching in-container port)
- **`-v ~/.cache/huggingface:...`** — mount the host's HF cache so model weights aren't re-downloaded
- **`--tensor-parallel-size 1`** — no tensor-parallel sharding — single GPU
- **`--trust-remote-code`** — allow model-provided custom code (required for some architectures)
- **`--kv-cache-dtype fp8`** — store the KV cache in fp8 to cut memory use
- **`--attention-backend flashinfer`** — use FlashInfer for attention kernels
- **`--moe-backend marlin`** — use Marlin kernels for the MoE layers
- **`--gpu-memory-utilization 0.4`** — cap vLLM to 40% of GPU memory
- **`--max-model-len 262144`** — max context length (256K tokens)
- **`--max-num-seqs 4`** — max concurrent sequences
- **`--max-num-batched-tokens 8192`** — max tokens per batching step
- **`--enable-chunked-prefill`** — split long prefills into chunks interleaved with decode steps
- **`--async-scheduling`** — overlap request scheduling with GPU execution
- **`--enable-prefix-caching`** — reuse KV cache across requests sharing a prompt prefix
- **`--speculative-config`** — speculative decoding via MTP, 3 draft tokens, Triton MoE backend
- **`--load-format fastsafetensors`** — faster safetensors loading path
- **`--reasoning-parser qwen3`** — parse Qwen3-style reasoning/thinking blocks
- **`--tool-call-parser qwen3_xml`** — parse Qwen3's XML-style tool calls
- **`--enable-auto-tool-choice`** — let the server auto-decide when to emit a tool call

> **Note:** matches the "Known gotcha" in `CLAUDE.md` — whichever model is served, the name in `opencode/opencode.json` and every `opencode/agents/*.md` must match it; update all of them when switching.
