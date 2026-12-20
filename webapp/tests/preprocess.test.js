import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCsv } from '../src/data/csvLoader.js';
import {
  StandardScaler,
  computeRanges,
  dedupeRows,
  stratifiedSplit,
  toFeatureVector,
} from '../src/data/preprocess.js';

const here = dirname(fileURLToPath(import.meta.url));
const csvText = readFileSync(resolve(here, '..', '..', 'heart.csv'), 'utf8');

describe('csvLoader', () => {
  it('parses all 1,025 rows with numeric values', () => {
    const rows = parseCsv(csvText);
    expect(rows).toHaveLength(1025);
    expect(Object.keys(rows[0])).toHaveLength(14);
    expect(rows[0]).toMatchObject({
      age: 52,
      sex: 1,
      cp: 0,
      trestbps: 125,
      chol: 212,
      target: 0,
    });
    for (const row of rows) {
      for (const value of Object.values(row)) {
        expect(Number.isFinite(value)).toBe(true);
      }
    }
  });

  it('rejects malformed headers and non-numeric cells', () => {
    expect(() => parseCsv('')).toThrow(/empty/i);
    expect(() => parseCsv('age,sex\n1,2')).toThrow(/header/i);
    expect(() =>
      parseCsv(
        'age,sex,cp,trestbps,chol,fbs,restecg,thalach,exang,oldpeak,slope,ca,thal,target\n' +
          'abc,1,0,125,212,0,1,168,0,1,2,2,3,0',
      ),
    ).toThrow(/not numeric/i);
    expect(() =>
      parseCsv(
        'age,sex,cp,trestbps,chol,fbs,restecg,thalach,exang,oldpeak,slope,ca,thal,target\n' +
          '52,1,0,125,212',
      ),
    ).toThrow(/expected 14 values/i);
  });
});

describe('preprocess', () => {
  const deduped = dedupeRows(parseCsv(csvText));

  it('removes exact duplicates: 1,025 rows become 302 unique rows', () => {
    expect(deduped).toHaveLength(302);
  });

  it('computes dataset ranges from unique rows', () => {
    const ranges = computeRanges(deduped);
    expect(ranges.age).toEqual({ min: 29, max: 77 });
    expect(ranges.trestbps).toEqual({ min: 94, max: 200 });
    expect(ranges.chol).toEqual({ min: 126, max: 564 });
    expect(ranges.thalach).toEqual({ min: 71, max: 202 });
    expect(ranges.oldpeak.min).toBe(0);
    expect(ranges.oldpeak.max).toBeCloseTo(6.2, 10);
    expect(ranges.ca).toEqual({ min: 0, max: 4 });
    expect(ranges.thal).toEqual({ min: 0, max: 3 });
  });

  it('performs a deterministic stratified 80/20 split', () => {
    const first = stratifiedSplit(deduped, { testRatio: 0.2, seed: 2 });
    const second = stratifiedSplit(deduped, { testRatio: 0.2, seed: 2 });

    expect(first.train).toHaveLength(241);
    expect(first.test).toHaveLength(61);
    expect(first.train.length + first.test.length).toBe(302);

    expect(first.train).toEqual(second.train);
    expect(first.test).toEqual(second.test);

    const trainPositives = first.train.filter((row) => row.target === 1).length;
    const testPositives = first.test.filter((row) => row.target === 1).length;
    expect(trainPositives).toBe(131);
    expect(testPositives).toBe(33);
    expect(trainPositives / first.train.length).toBeCloseTo(164 / 302, 1);
  });

  it('fits z-score scaling on train only with zero mean and unit std', () => {
    const { train, test } = stratifiedSplit(deduped, { testRatio: 0.2, seed: 2 });
    const trainVectors = train.map(toFeatureVector);
    const scaler = new StandardScaler().fit(trainVectors);
    const trainScaled = scaler.transform(trainVectors);
    const testScaled = scaler.transform(test.map(toFeatureVector));

    for (let j = 0; j < trainScaled[0].length; j += 1) {
      const column = trainScaled.map((row) => row[j]);
      const mean = column.reduce((sum, value) => sum + value, 0) / column.length;
      const variance =
        column.reduce((sum, value) => sum + (value - mean) ** 2, 0) / column.length;
      expect(mean).toBeCloseTo(0, 10);
      expect(Math.sqrt(variance)).toBeCloseTo(1, 10);
    }

    expect(scaler.means).toHaveLength(13);
    expect(scaler.stds).toHaveLength(13);
    const testOnlyScaler = new StandardScaler().fit(test.map(toFeatureVector));
    expect(scaler.means).not.toEqual(testOnlyScaler.means);
    expect(testScaled).toHaveLength(61);
    for (const row of testScaled) {
      for (const value of row) {
        expect(Number.isFinite(value)).toBe(true);
      }
    }
  });

  it('guards against zero standard deviation', () => {
    const scaler = new StandardScaler().fit([
      [1, 5],
      [1, 7],
      [1, 9],
    ]);
    expect(scaler.stds[0]).toBe(1);
    expect(scaler.transformRow([1, 7])[0]).toBe(0);
    expect(scaler.transformRow([1, 7])[1]).toBe(0);
  });
});
