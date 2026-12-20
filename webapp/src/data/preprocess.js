import { FEATURE_KEYS, TARGET_KEY } from '../config/features.js';

export function toFeatureVector(row) {
  return FEATURE_KEYS.map((key) => row[key]);
}

export function dedupeRows(rows) {
  const seen = new Set();
  const unique = [];
  const keys = [...FEATURE_KEYS, TARGET_KEY];
  for (const row of rows) {
    const signature = keys.map((key) => row[key]).join('|');
    if (!seen.has(signature)) {
      seen.add(signature);
      unique.push(row);
    }
  }
  return unique;
}

export function computeRanges(rows) {
  const ranges = {};
  for (const key of FEATURE_KEYS) {
    let min = Infinity;
    let max = -Infinity;
    for (const row of rows) {
      const value = row[key];
      if (value < min) min = value;
      if (value > max) max = value;
    }
    ranges[key] = { min, max };
  }
  return ranges;
}

export function createPrng(seed = 2) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(array, rng) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function stratifiedSplit(rows, { testRatio = 0.2, seed = 2 } = {}) {
  if (!Number.isFinite(testRatio) || testRatio <= 0 || testRatio >= 1) {
    throw new Error('testRatio must be between 0 and 1.');
  }
  const rng = createPrng(seed);
  const groups = new Map();
  for (const row of rows) {
    const label = row[TARGET_KEY];
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(row);
  }

  const train = [];
  const test = [];
  const labels = [...groups.keys()].sort((a, b) => a - b);
  for (const label of labels) {
    const group = shuffle(groups.get(label), rng);
    const testCount = Math.round(group.length * testRatio);
    test.push(...group.slice(0, testCount));
    train.push(...group.slice(testCount));
  }

  return {
    train: shuffle(train, rng),
    test: shuffle(test, rng),
  };
}

export class StandardScaler {
  constructor() {
    this.means = [];
    this.stds = [];
  }

  fit(matrix) {
    if (!Array.isArray(matrix) || matrix.length === 0) {
      throw new Error('Cannot fit scaler on an empty dataset.');
    }
    const featureCount = matrix[0].length;
    const rowCount = matrix.length;
    this.means = new Array(featureCount).fill(0);
    this.stds = new Array(featureCount).fill(0);

    for (const row of matrix) {
      for (let j = 0; j < featureCount; j += 1) {
        this.means[j] += row[j];
      }
    }
    for (let j = 0; j < featureCount; j += 1) {
      this.means[j] /= rowCount;
    }
    for (const row of matrix) {
      for (let j = 0; j < featureCount; j += 1) {
        const diff = row[j] - this.means[j];
        this.stds[j] += diff * diff;
      }
    }
    for (let j = 0; j < featureCount; j += 1) {
      const std = Math.sqrt(this.stds[j] / rowCount);
      this.stds[j] = std === 0 ? 1 : std;
    }
    return this;
  }

  transformRow(vector) {
    return vector.map((value, j) => (value - this.means[j]) / this.stds[j]);
  }

  transform(matrix) {
    return matrix.map((row) => this.transformRow(row));
  }
}
