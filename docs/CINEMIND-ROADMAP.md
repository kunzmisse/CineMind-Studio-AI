# CineMind Studio AI — engineering roadmap

## Implemented foundation
- Next.js application and Supabase authentication integration.
- Project and generation schema migration.
- Private asset bucket policies scoped to authenticated user folders.
- CPU compute prototype: symmetric INT8 quantization and tiled matrix multiplication.
- Neural numerical primitives: ReLU, GELU, softmax, RMS normalization and single-head scaled dot-product attention.
- Authenticated CPU benchmark endpoint and studio benchmark page.

## Build sequence

### 1. Platform hardening
- Apply and verify Supabase migrations.
- Configure production environment variables in Vercel.
- Verify authentication, project CRUD, private object storage and row-level security.
- Add request limits and observability to compute endpoints.

### 2. Compute runtime
- Define typed tensor storage, shape/stride semantics and deterministic kernels.
- Add operator tests and numerical tolerances.
- Add model graph format, graph validation, memory planning and operator fusion.
- Benchmark against a clearly named baseline on the same host and workload.

### 3. Model execution
- Select permissively licensed open-weight models and record license, model hash and provenance.
- Build a CPU-compatible small-model runner for supported tasks.
- Add model download/cache lifecycle and resource limits.
- Do not advertise a model as available until its weights are present and inference passes evaluation.

### 4. Creative orchestration
- Persist generation jobs in Supabase.
- Add worker leases, retries, cancellation and progress events.
- Separate text planning, image, audio and video pipelines.
- Store outputs in private Supabase Storage with signed download URLs.

### 5. Scale
- Add optional GPU worker backend without coupling the product to one hardware vendor.
- Train or fine-tune CineMind models only with suitable datasets, rights, compute and evaluation.
- Publish reproducible quality, latency, throughput and cost benchmarks.

## Honest capability boundary
The current CPU code executes numerical operations and can be benchmarked. It is not a foundation-model training system and cannot by itself create coherent video, images, voices or music. A working generative feature requires compatible model weights and enough compute to run them. No claim of outperforming GPUs or other runtimes is made without reproducible evidence.
