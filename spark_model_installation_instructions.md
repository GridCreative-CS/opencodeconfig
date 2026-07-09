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

## nvidia/Qwen3.6-35B-A3B-NVFP4 (MoE)

```bash
docker run -d --name vllm-qw36-35b \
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
- **First launch:** weights must already be in the HF cache (`HF_HUB_OFFLINE=1`) — run `hf download nvidia/Qwen3.6-27B-NVFP4` once beforehand.
- **Port 8001 end to end:** `--port 8001` and `-p 8001:8001` — the 27B serves on 8001 everywhere, matching the `localllm27b` provider.

## Running both at once

The 128 GB unified memory fits both: each instance is capped at its `--gpu-memory-utilization` × 128 GB, so 0.4 + 0.4 ≈ 102 GB total, leaving ~26 GB for the OS. To run them side by side:

- **No edits needed** — the commands above already publish distinct host ports (35B → 8000, 27B → 8001); launch them as written.
- **Start them sequentially** — wait for `Application startup complete` before launching the second, so the startup memory profiling of one doesn't race the other's allocation.
- **They share the GPU** — an idle model costs only memory, but when both decode at the same time they split compute and the ~273 GB/s memory bandwidth, so each slows down. For single-user use (one model active at a time) this is a non-issue.
- **Keep the utilization sum ≤ ~0.8** — the OS lives in the same memory pool.
- **Optional rebalance:** the 35B doesn't need its 13.5× headroom. `0.35` for the 35B (still ≈10× at 256K) and `0.45` for the 27B (≈4× at 256K, fully covering `--max-num-seqs 4`) spends the same 102 GB better.

## Flag reference

Documents the 35B command; all shared flags apply to the 27B unchanged.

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
