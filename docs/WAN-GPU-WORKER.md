# CineMind Wan GPU Worker

## Model selected

CineMind's first real text-to-video backend is **Wan2.2-TI2V-5B** from Wan-AI. The upstream model card identifies the checkpoint as Apache-2.0 and documents text-to-video and image-to-video at 720p/24fps. The upstream instructions specify a single GPU with at least 24 GB VRAM for the 5B checkpoint (for example, an RTX 4090), using CPU offload and T5-on-CPU options. The upstream report states that a five-second 720p clip can take under nine minutes on a consumer GPU; actual time depends on hardware and settings.

- Upstream code: https://github.com/Wan-Video/Wan2.2
- Model weights: https://huggingface.co/Wan-AI/Wan2.2-TI2V-5B
- Model licence: Apache-2.0 (keep the upstream notices and review the licence before redistribution).

## Architecture

- Vercel remains the authenticated web/API layer.
- Supabase stores projects, generation jobs and finished video assets.
- The existing Render CPU service remains the fallback renderer.
- This folder is a separate CUDA/NVIDIA worker image. It implements the same authenticated job contract as the CPU worker.
- The Next.js generation API selects the GPU worker only when `CINEMIND_GPU_ENGINE_URL` is set; otherwise it uses the existing CPU fallback.

The GPU worker verifies the user's Supabase access token against Supabase Auth. It does not need the Supabase service-role key. The privileged storage upload stays in the Next.js server API.

## GPU host requirements

This is **not deployable to the current Render free CPU service**. The host must provide:
- NVIDIA CUDA-compatible GPU with 24 GB or more VRAM for the documented 5B setup.
- NVIDIA container runtime / GPU passthrough.
- Persistent storage for `/models` (large model checkpoint) and `/data` (job outputs).
- A public HTTPS endpoint protected by the worker's Supabase JWT check.
- Enough disk for the model weights and temporary video output.

Build the image from this repository with `cinemind-gpu-worker/Dockerfile`, and run it with GPU access. Set these server-side environment variables on the GPU host:
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- Optional `WAN_JOB_TIMEOUT_SECONDS` (defaults to 2400).

Mount persistent volumes at `/models` and `/data`. On first startup, the container downloads `Wan-AI/Wan2.2-TI2V-5B` into `/models/Wan2.2-TI2V-5B`; subsequent starts reuse the mounted model directory.

Then set `CINEMIND_GPU_ENGINE_URL=https://YOUR-GPU-HOST` in Vercel (server-side only) and redeploy. Do not set this to the CPU Render URL.

## Important current limitations

- The GPU worker source and model integration are committed, but no GPU host is provisioned or connected yet.
- A real generation has not been run or benchmarked in CineMind.
- Initial worker implementation generates one coherent clip from the submitted scene descriptions; multi-shot editing, character continuity, soundtrack and voice casting are later pipeline stages.
- Job metadata is held in worker memory and output files are on its mounted data volume. For production scale, replace this with a durable queue and object-storage-backed job state.
- Do not expose Supabase service-role credentials to the GPU worker or browser.
