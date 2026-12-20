import { beforeAll, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SAMPLE_PATIENT } from '../src/config/features.js';
import {
  accuracy,
  computeMetrics,
  confusionMatrix,
  precision,
  recall,
} from '../src/ml/metrics.js';
import { predictProba, sigmoid } from '../src/ml/logisticRegression.js';
import {
  buildModelFromCsv,
  initialize,
  resetPredictionCache,
} from '../src/services/predictionService.js';

const here = dirname(fileURLToPath(import.meta.url));
const csvText = readFileSync(resolve(here, '..', '..', 'heart.csv'), 'utf8');

let service;

beforeAll(() => {
  service = buildModelFromCsv(csvText);
});

describe('logistic regression pipeline', () => {
  it('trains on the deduplicated dataset with a stratified split', () => {
    const { stats } = service;
    expect(stats.rawCount).toBe(1025);
    expect(stats.uniqueCount).toBe(302);
    expect(stats.trainSize).toBe(241);
    expect(stats.testSize).toBe(61);
    expect(stats.converged).toBe(true);
    expect(stats.iterations).toBeGreaterThan(0);
    expect(stats.iterations).toBeLessThanOrEqual(5000);
  });

  it('produces finite weights and no NaN or Infinity', () => {
    const { model } = service;
    expect(model.weights).toHaveLength(13);
    for (const weight of model.weights) {
      expect(Number.isFinite(weight)).toBe(true);
    }
    expect(Number.isFinite(model.bias)).toBe(true);
    expect(Number.isFinite(model.finalLoss)).toBe(true);
  });

  it('achieves reasonable training and test accuracy', () => {
    const { stats } = service;
    expect(stats.trainAccuracy).toBeGreaterThan(0.8);
    expect(stats.testAccuracy).toBeGreaterThan(0.75);
    expect(stats.trainAccuracy).toBeLessThanOrEqual(1);
    expect(stats.testAccuracy).toBeLessThanOrEqual(1);
    const trainMatrix = stats.trainMetrics.confusionMatrix;
    const testMatrix = stats.testMetrics.confusionMatrix;
    expect(trainMatrix.tp + trainMatrix.tn + trainMatrix.fp + trainMatrix.fn).toBe(
      stats.trainSize,
    );
    expect(testMatrix.tp + testMatrix.tn + testMatrix.fp + testMatrix.fn).toBe(
      stats.testSize,
    );
  });

  it('keeps probabilities within [0, 1] and predicts the notebook sample as 0', () => {
    const result = service.predict(SAMPLE_PATIENT);
    expect(result.probability).toBeGreaterThanOrEqual(0);
    expect(result.probability).toBeLessThanOrEqual(1);
    expect(Number.isNaN(result.probability)).toBe(false);
    expect(result.prediction).toBe(0);
    expect(result.label).toBe('Lower likelihood of Heart Disease (0)');
    expect(result.probability).toBeLessThan(0.5);
    expect(result.patient).toEqual(SAMPLE_PATIENT);
  });

  it('returns bounded probabilities for extreme inputs without throwing', () => {
    const extremeHigh = service.predict({
      ...SAMPLE_PATIENT,
      age: 77,
      trestbps: 200,
      chol: 564,
      thalach: 202,
      oldpeak: 6.2,
      ca: 4,
    });
    const extremeLow = service.predict({
      ...SAMPLE_PATIENT,
      age: 29,
      trestbps: 94,
      chol: 126,
      thalach: 71,
      oldpeak: 0,
      ca: 0,
    });
    for (const result of [extremeHigh, extremeLow]) {
      expect(Number.isFinite(result.probability)).toBe(true);
      expect(result.probability).toBeGreaterThanOrEqual(0);
      expect(result.probability).toBeLessThanOrEqual(1);
      expect([0, 1]).toContain(result.prediction);
    }
  });

  it('throws on missing or invalid patient values', () => {
    const { age, ...missingAge } = SAMPLE_PATIENT;
    expect(() => service.predict(missingAge)).toThrow(/age/);
    expect(() => service.predict({ ...SAMPLE_PATIENT, chol: NaN })).toThrow(/chol/);
  });

  it('initializes via loadHeartCsv when called with no arguments', async () => {
    resetPredictionCache();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      text: async () => csvText,
    });
    try {
      const initialized = await initialize();
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect(initialized.stats.uniqueCount).toBe(302);
      expect(initialized.predict(SAMPLE_PATIENT).prediction).toBe(0);
    } finally {
      fetchSpy.mockRestore();
      resetPredictionCache();
    }
  });
});

describe('ml helpers', () => {
  it('sigmoid is stable for extreme inputs', () => {
    expect(sigmoid(0)).toBe(0.5);
    expect(sigmoid(1000)).toBe(1);
    expect(sigmoid(-1000)).toBe(0);
    expect(Number.isFinite(sigmoid(-1000))).toBe(true);
  });

  it('computes metrics and confusion matrix', () => {
    const yTrue = [1, 1, 0, 0, 1, 0];
    const yPred = [1, 0, 0, 1, 1, 0];
    expect(confusionMatrix(yTrue, yPred)).toEqual({ tp: 2, tn: 2, fp: 1, fn: 1 });
    expect(accuracy(yTrue, yPred)).toBeCloseTo(4 / 6, 10);
    expect(precision(yTrue, yPred)).toBeCloseTo(2 / 3, 10);
    expect(recall(yTrue, yPred)).toBeCloseTo(2 / 3, 10);
    expect(computeMetrics(yTrue, yPred).accuracy).toBeCloseTo(4 / 6, 10);
  });

  it('predictProba handles a hand-built model', () => {
    const model = { weights: [1, -1], bias: 0 };
    expect(predictProba(model, [0, 0])).toBe(0.5);
    expect(predictProba(model, [1, -1])).toBeGreaterThan(0.5);
    expect(predictProba(model, [-1, 1])).toBeLessThan(0.5);
  });
});
