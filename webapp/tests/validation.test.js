import { beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SAMPLE_PATIENT } from '../src/config/features.js';
import { parseCsv } from '../src/data/csvLoader.js';
import { computeRanges, dedupeRows } from '../src/data/preprocess.js';
import { validateInput } from '../src/validation/validateInput.js';

const here = dirname(fileURLToPath(import.meta.url));
const csvText = readFileSync(resolve(here, '..', '..', 'heart.csv'), 'utf8');

let ranges;

beforeAll(() => {
  ranges = computeRanges(dedupeRows(parseCsv(csvText)));
});

describe('validateInput', () => {
  it('accepts a valid sample patient and returns numeric cleaned values', () => {
    const result = validateInput(SAMPLE_PATIENT, ranges);
    expect(result.errors).toEqual({});
    expect(result.warnings).toEqual([]);
    expect(result.cleaned).toEqual(SAMPLE_PATIENT);
  });

  it('rejects blood pressure entered as 120/80 with a friendly message', () => {
    const result = validateInput(
      { ...SAMPLE_PATIENT, trestbps: '120/80' },
      ranges,
    );
    expect(result.errors.trestbps).toMatch(/top \(systolic\)|120/i);
    expect(result.warnings).toEqual([]);
  });

  it('rejects blank, non-numeric, NaN, and Infinity inputs', () => {
    const result = validateInput(
      {
        ...SAMPLE_PATIENT,
        age: '',
        trestbps: '   ',
        chol: 'abc',
        thalach: 'Infinity',
        oldpeak: 'NaN',
      },
      ranges,
    );
    expect(Object.keys(result.errors).sort()).toEqual(
      ['age', 'chol', 'oldpeak', 'thalach', 'trestbps'].sort(),
    );
    expect(validateInput({}, ranges).errors).toBeTruthy();
    expect(Object.keys(validateInput({}, ranges).errors)).toHaveLength(13);
  });

  it('rejects invalid dropdown codes', () => {
    const result = validateInput(
      { ...SAMPLE_PATIENT, sex: 5, cp: 9, thal: '4', slope: -1, ca: 7 },
      ranges,
    );
    expect(Object.keys(result.errors).sort()).toEqual(
      ['ca', 'cp', 'sex', 'slope', 'thal'].sort(),
    );
  });

  it('rejects medically impossible numbers', () => {
    const low = validateInput(
      {
        ...SAMPLE_PATIENT,
        age: -5,
        trestbps: 0,
        chol: 0,
        oldpeak: -1,
      },
      ranges,
    );
    expect(low.errors.age).toBeTruthy();
    expect(low.errors.trestbps).toBeTruthy();
    expect(low.errors.chol).toBeTruthy();
    expect(low.errors.oldpeak).toBeTruthy();

    const high = validateInput(
      {
        ...SAMPLE_PATIENT,
        trestbps: 1000,
        chol: 5000,
        oldpeak: 99,
      },
      ranges,
    );
    expect(high.errors.trestbps).toBeTruthy();
    expect(high.errors.chol).toBeTruthy();
    expect(high.errors.oldpeak).toBeTruthy();
  });

  it('rejects non-integer values for integer fields', () => {
    const result = validateInput({ ...SAMPLE_PATIENT, age: 52.5 }, ranges);
    expect(result.errors.age).toMatch(/whole number/i);
  });

  it('warns when plausible values fall outside the training dataset range', () => {
    const low = validateInput({ ...SAMPLE_PATIENT, trestbps: 85 }, ranges);
    expect(low.errors).toEqual({});
    expect(low.warnings).toHaveLength(1);
    expect(low.warnings[0].field).toBe('trestbps');
    expect(low.warnings[0].message).toMatch(/outside the training dataset range/i);
    expect(low.warnings[0].message).toContain('94');
    expect(low.warnings[0].message).toContain('200');
    expect(low.cleaned.trestbps).toBe(85);

    const high = validateInput(
      { ...SAMPLE_PATIENT, trestbps: 210, chol: 600 },
      ranges,
    );
    expect(high.errors).toEqual({});
    expect(high.warnings.map((warning) => warning.field).sort()).toEqual([
      'chol',
      'trestbps',
    ]);
    expect(high.cleaned.trestbps).toBe(210);
    expect(high.cleaned.chol).toBe(600);
  });

  it('accepts numeric strings from form inputs', () => {
    const stringValues = Object.fromEntries(
      Object.entries(SAMPLE_PATIENT).map(([key, value]) => [key, String(value)]),
    );
    const result = validateInput(stringValues, ranges);
    expect(result.errors).toEqual({});
    expect(result.cleaned).toEqual(SAMPLE_PATIENT);
  });
});
