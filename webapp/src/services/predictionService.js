import { FEATURE_KEYS } from '../config/features.js';
import { loadHeartCsv, parseCsv } from '../data/csvLoader.js';
import {
  StandardScaler,
  computeRanges,
  dedupeRows,
  stratifiedSplit,
  toFeatureVector,
} from '../data/preprocess.js';
import { predict, predictProba, trainLogisticRegression } from '../ml/logisticRegression.js';
import { computeMetrics } from '../ml/metrics.js';

const LABELS = {
  1: 'Higher likelihood of Heart Disease (1)',
  0: 'Lower likelihood of Heart Disease (0)',
};

export function buildModelFromRows(parsed) {
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('The heart dataset is empty or could not be read.');
  }
  const uniqueRows = dedupeRows(parsed);
  if (uniqueRows.length < 10) {
    throw new Error('Not enough unique records were found to train the model.');
  }
  const ranges = computeRanges(uniqueRows);
  const { train, test } = stratifiedSplit(uniqueRows, { testRatio: 0.2, seed: 2 });

  const trainVectors = train.map(toFeatureVector);
  const trainLabels = train.map((row) => row.target);
  const testVectors = test.map(toFeatureVector);
  const testLabels = test.map((row) => row.target);

  const scaler = new StandardScaler().fit(trainVectors);
  const trainScaled = scaler.transform(trainVectors);
  const testScaled = scaler.transform(testVectors);

  const model = trainLogisticRegression(trainScaled, trainLabels, {
    learningRate: 0.5,
    maxIterations: 5000,
    l2: 0.001,
    tolerance: 1e-9,
  });

  const trainPredictions = trainScaled.map((vector) => predict(model, vector));
  const testPredictions = testScaled.map((vector) => predict(model, vector));
  const trainMetrics = computeMetrics(trainLabels, trainPredictions);
  const testMetrics = computeMetrics(testLabels, testPredictions);

  const stats = {
    rawCount: parsed.length,
    uniqueCount: uniqueRows.length,
    trainSize: train.length,
    testSize: test.length,
    trainAccuracy: trainMetrics.accuracy,
    testAccuracy: testMetrics.accuracy,
    trainMetrics,
    testMetrics,
    iterations: model.iterations,
    converged: model.converged,
    finalLoss: model.finalLoss,
  };

  function predictPatient(patient) {
    const rawVector = FEATURE_KEYS.map((key) => {
      const value = patient[key];
      if (!Number.isFinite(value)) {
        throw new Error(`Missing or invalid value for "${key}".`);
      }
      return value;
    });
    const scaled = scaler.transformRow(rawVector);
    const probability = predictProba(model, scaled);
    const prediction = probability >= 0.5 ? 1 : 0;
    return {
      prediction,
      probability,
      label: LABELS[prediction],
      patient: { ...patient },
    };
  }

  return {
    model,
    scaler,
    stats,
    ranges,
    featureKeys: FEATURE_KEYS,
    predict: predictPatient,
  };
}

export function buildModelFromCsv(csvText) {
  return buildModelFromRows(parseCsv(csvText));
}

let cachedPromise = null;

export function initialize(csvText) {
  if (!cachedPromise) {
    cachedPromise = (
      csvText != null
        ? Promise.resolve(csvText).then(buildModelFromCsv)
        : loadHeartCsv().then(buildModelFromRows)
    ).catch((error) => {
      cachedPromise = null;
      throw error;
    });
  }
  return cachedPromise;
}

export function resetPredictionCache() {
  cachedPromise = null;
}
