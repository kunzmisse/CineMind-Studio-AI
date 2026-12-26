# CineMind Compute

**Status: experimental CPU prototype — version 0.1.0**

CineMind Compute is the first in-repository implementation of our own compute runtime. The goal is to create an independently testable foundation for future CineMind inference workloads, with no external AI-provider API required by this kernel.

## What exists now

- Symmetric INT8 matrix quantization.
- Tiled INT8 matrix multiplication, dequantized to JavaScript numbers.
- A deterministic CPU benchmark comparing the quantized result with a float reference.
- Maximum and mean absolute error reporting.
- An HTTP endpoint at `POST /api/compute/benchmark`.

Example request:

```json
{ "size": 48, "tileSize": 16 }
```

The benchmark accepts sizes from 8 to 128 and tile sizes from 4 to 128. It returns elapsed time, estimated operations per second, and numerical error. Results are specific to the machine running the server.

## What this does not claim

This prototype is not a generative model, does not create videos or images, and has not been shown to outperform GPUs or established inference runtimes. INT8 quantization can reduce arithmetic precision; accuracy must be measured for every future model and workload. JavaScript typed arrays do not guarantee hardware-native INT8 acceleration.

## Architecture direction

1. **Compute kernels:** matrix multiplication, normalization, attention primitives, convolution and tensor layouts.
2. **Runtime:** model graph, memory planner, operator fusion and CPU execution.
3. **Scheduler:** bounded job queue, cancellation, priorities and resource limits.
4. **Backends:** portable CPU first; optional GPU backends only when compatible hardware is available.
5. **Evaluation:** reproducible benchmark suite measuring latency, throughput, memory and task quality against named baselines.
6. **Generative systems:** integrate properly licensed open-weight models and later evaluate CineMind-trained models.

## Next engineering milestones

- Add unit tests for quantization error and matrix dimensions.
- Add benchmark cases for rectangular matrices and multiple tile sizes.
- Implement memory-aware tensor storage and fused operators.
- Add a small, genuinely executable text model only after selecting a license-compatible model and defining its runtime.
- Add image/video inference only when a compatible model and adequate compute capacity are available.

No external AI API key is required for the current CPU kernel. Hosting still consumes CPU and memory resources.
