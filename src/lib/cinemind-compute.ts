/**
 * CineMind Compute — experimental CPU inference primitives.
 *
 * This is original application code, not a trained AI model or a replacement
 * for GPU hardware. It provides symmetric INT8 quantization and tiled matrix
 * multiplication so we can benchmark accuracy and throughput on available CPUs.
 */

export type Matrix = number[][];
export type ComputeBenchmark = {
  engine: "CineMind Compute CPU / INT8";
  shape: { m: number; k: number; n: number };
  tileSize: number;
  elapsedMs: number;
  operations: number;
  gigaOpsPerSecond: number;
  maxAbsoluteError: number;
  meanAbsoluteError: number;
  quantization: "symmetric-int8";
};

type QuantizedMatrix = {
  values: Int8Array;
  rows: number;
  cols: number;
  scale: number;
};

function assertMatrix(matrix: Matrix, name: string): { rows: number; cols: number } {
  if (!Array.isArray(matrix) || matrix.length === 0 || !Array.isArray(matrix[0]) || matrix[0].length === 0) {
    throw new Error(name + " must be a non-empty matrix");
  }
  const cols = matrix[0].length;
  if (matrix.some((row) => !Array.isArray(row) || row.length !== cols || row.some((v) => !Number.isFinite(v)))) {
    throw new Error(name + " must be rectangular and contain only finite numbers");
  }
  return { rows: matrix.length, cols };
}

function quantizeInt8(matrix: Matrix): QuantizedMatrix {
  const { rows, cols } = assertMatrix(matrix, "matrix");
  let maxAbs = 0;
  for (const row of matrix) for (const value of row) maxAbs = Math.max(maxAbs, Math.abs(value));
  const scale = maxAbs === 0 ? 1 : maxAbs / 127;
  const values = new Int8Array(rows * cols);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      values[r * cols + c] = Math.max(-127, Math.min(127, Math.round(matrix[r][c] / scale)));
    }
  }
  return { values, rows, cols, scale };
}

export function multiplyFloat(a: Matrix, b: Matrix): Matrix {
  const ad = assertMatrix(a, "A");
  const bd = assertMatrix(b, "B");
  if (ad.cols !== bd.rows) throw new Error("A columns must equal B rows");
  const out = Array.from({ length: ad.rows }, () => new Array<number>(bd.cols).fill(0));
  for (let i = 0; i < ad.rows; i++) {
    for (let k = 0; k < ad.cols; k++) {
      const value = a[i][k];
      for (let j = 0; j < bd.cols; j++) out[i][j] += value * b[k][j];
    }
  }
  return out;
}

/** INT8 tiled matrix multiplication with per-matrix symmetric scales. */
export function multiplyInt8Tiled(a: Matrix, b: Matrix, tileSize = 32): Matrix {
  const ad = assertMatrix(a, "A");
  const bd = assertMatrix(b, "B");
  if (ad.cols !== bd.rows) throw new Error("A columns must equal B rows");
  if (!Number.isInteger(tileSize) || tileSize < 4 || tileSize > 128) throw new Error("tileSize must be an integer from 4 to 128");

  const qa = quantizeInt8(a);
  const qb = quantizeInt8(b);
  const out = Array.from({ length: ad.rows }, () => new Array<number>(bd.cols).fill(0));
  const block = tileSize;

  for (let ii = 0; ii < ad.rows; ii += block) {
    for (let kk = 0; kk < ad.cols; kk += block) {
      for (let jj = 0; jj < bd.cols; jj += block) {
        const iEnd = Math.min(ii + block, ad.rows);
        const kEnd = Math.min(kk + block, ad.cols);
        const jEnd = Math.min(jj + block, bd.cols);
        for (let i = ii; i < iEnd; i++) {
          for (let k = kk; k < kEnd; k++) {
            const av = qa.values[i * qa.cols + k];
            for (let j = jj; j < jEnd; j++) {
              out[i][j] += av * qb.values[k * qb.cols + j];
            }
          }
        }
      }
    }
  }

  const dequantScale = qa.scale * qb.scale;
  for (let i = 0; i < ad.rows; i++) {
    for (let j = 0; j < bd.cols; j++) out[i][j] *= dequantScale;
  }
  return out;
}

function seededMatrix(rows: number, cols: number, seed: number): Matrix {
  let state = seed >>> 0;
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return ((state / 4294967296) * 2 - 1);
  }));
}

export function runComputeBenchmark(size = 48, tileSize = 16): ComputeBenchmark {
  if (!Number.isInteger(size) || size < 8 || size > 128) throw new Error("size must be an integer from 8 to 128");
  const a = seededMatrix(size, size, 20261226);
  const b = seededMatrix(size, size, 20261227);

  // Warm-up avoids measuring one-time JIT setup as part of the main sample.
  multiplyInt8Tiled(a, b, tileSize);
  const start = performance.now();
  const actual = multiplyInt8Tiled(a, b, tileSize);
  const elapsedMs = Math.max(0.001, performance.now() - start);
  const reference = multiplyFloat(a, b);

  let maxAbsoluteError = 0;
  let totalError = 0;
  for (let i = 0; i < size; i++) {
    for (let j = 0; j < size; j++) {
      const error = Math.abs(actual[i][j] - reference[i][j]);
      maxAbsoluteError = Math.max(maxAbsoluteError, error);
      totalError += error;
    }
  }

  const operations = 2 * size * size * size;
  return {
    engine: "CineMind Compute CPU / INT8",
    shape: { m: size, k: size, n: size },
    tileSize,
    elapsedMs: Number(elapsedMs.toFixed(3)),
    operations,
    gigaOpsPerSecond: Number((operations / (elapsedMs / 1000) / 1e9).toFixed(6)),
    maxAbsoluteError: Number(maxAbsoluteError.toFixed(6)),
    meanAbsoluteError: Number((totalError / (size * size)).toFixed(6)),
    quantization: "symmetric-int8",
  };
}
