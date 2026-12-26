/**
 * CineMind Neural — portable CPU-side numerical primitives.
 * These are building blocks, not a trained or generative model.
 */
import type { Matrix } from "./cinemind-compute";

export function relu(input: Matrix): Matrix {
  return input.map((row) => row.map((v) => Math.max(0, v)));
}

export function gelu(input: Matrix): Matrix {
  const c = Math.sqrt(2 / Math.PI);
  return input.map((row) => row.map((x) => 0.5 * x * (1 + Math.tanh(c * (x + 0.044715 * x ** 3)))));
}

export function softmax(input: Matrix): Matrix {
  return input.map((row) => {
    if (!row.length || row.some((v) => !Number.isFinite(v))) throw new Error("softmax expects finite, non-empty rows");
    const max = Math.max(...row);
    const exps = row.map((v) => Math.exp(v - max));
    const sum = exps.reduce((a, b) => a + b, 0);
    return exps.map((v) => v / sum);
  });
}

export function rmsNorm(input: Matrix, epsilon = 1e-6): Matrix {
  if (!(epsilon > 0) || !Number.isFinite(epsilon)) throw new Error("epsilon must be positive");
  return input.map((row) => {
    if (!row.length || row.some((v) => !Number.isFinite(v))) throw new Error("rmsNorm expects finite, non-empty rows");
    const meanSquare = row.reduce((sum, value) => sum + value * value, 0) / row.length;
    const scale = 1 / Math.sqrt(meanSquare + epsilon);
    return row.map((value) => value * scale);
  });
}

/** Single-head scaled dot-product attention for small CPU workloads. */
export function scaledDotProductAttention(query: Matrix, key: Matrix, value: Matrix): Matrix {
  const qCols = query[0]?.length ?? 0;
  const kCols = key[0]?.length ?? 0;
  const vCols = value[0]?.length ?? 0;
  if (!query.length || !key.length || !value.length || !qCols || qCols !== kCols || key.length !== value.length) {
    throw new Error("Incompatible attention matrix dimensions");
  }
  if ([...query, ...key, ...value].some((row) => row.some((v) => !Number.isFinite(v)))) {
    throw new Error("Attention inputs must be finite");
  }
  const scores = query.map((q) => key.map((k) =>
    q.reduce((sum, item, index) => sum + item * k[index], 0) / Math.sqrt(qCols)
  ));
  const weights = softmax(scores);
  return weights.map((row) => value[0].map((_, col) =>
    row.reduce((sum, weight, index) => sum + weight * value[index][col], 0)
  ));
}
