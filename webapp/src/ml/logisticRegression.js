export function sigmoid(z) {
  if (z >= 0) {
    return 1 / (1 + Math.exp(-z));
  }
  const exp = Math.exp(z);
  return exp / (1 + exp);
}

export function trainLogisticRegression(
  X,
  y,
  {
    learningRate = 0.5,
    maxIterations = 5000,
    l2 = 0.001,
    tolerance = 1e-9,
  } = {},
) {
  if (!Array.isArray(X) || !Array.isArray(y) || X.length === 0 || X.length !== y.length) {
    throw new Error('Training data is empty or feature/label lengths differ.');
  }
  const sampleCount = X.length;
  const featureCount = X[0].length;
  if (featureCount === 0) {
    throw new Error('Training data has no features.');
  }

  const weights = new Array(featureCount).fill(0);
  let bias = 0;
  let iterations = 0;
  let converged = false;
  let previousLoss = null;
  let finalLoss = 0;

  for (let iteration = 0; iteration < maxIterations; iteration += 1) {
    const gradW = new Array(featureCount).fill(0);
    let gradB = 0;
    let lossSum = 0;

    for (let i = 0; i < sampleCount; i += 1) {
      const row = X[i];
      let z = bias;
      for (let j = 0; j < featureCount; j += 1) {
        z += weights[j] * row[j];
      }
      let p = sigmoid(z);
      if (p < 1e-12) p = 1e-12;
      if (p > 1 - 1e-12) p = 1 - 1e-12;
      const target = y[i];
      lossSum -= target * Math.log(p) + (1 - target) * Math.log(1 - p);
      const error = p - target;
      gradB += error;
      for (let j = 0; j < featureCount; j += 1) {
        gradW[j] += error * row[j];
      }
    }

    for (let j = 0; j < featureCount; j += 1) {
      weights[j] -= learningRate * (gradW[j] / sampleCount + l2 * weights[j]);
    }
    bias -= (learningRate * gradB) / sampleCount;

    let l2Penalty = 0;
    for (let j = 0; j < featureCount; j += 1) {
      l2Penalty += weights[j] * weights[j];
    }
    finalLoss = lossSum / sampleCount + 0.5 * l2 * l2Penalty;
    iterations = iteration + 1;

    if (
      !Number.isFinite(finalLoss) ||
      weights.some((weight) => !Number.isFinite(weight)) ||
      !Number.isFinite(bias)
    ) {
      throw new Error('Logistic regression diverged (non-finite weights). Try a lower learning rate.');
    }

    if (previousLoss !== null && Math.abs(previousLoss - finalLoss) < tolerance) {
      converged = true;
      break;
    }
    previousLoss = finalLoss;
  }

  return {
    weights,
    bias,
    iterations,
    converged,
    finalLoss,
  };
}

export function predictProba(model, vector) {
  let z = model.bias;
  for (let j = 0; j < model.weights.length; j += 1) {
    z += model.weights[j] * vector[j];
  }
  const probability = sigmoid(z);
  if (!Number.isFinite(probability)) {
    throw new Error('Model produced a non-finite probability.');
  }
  return Math.min(1, Math.max(0, probability));
}

export function predict(model, vector) {
  return predictProba(model, vector) >= 0.5 ? 1 : 0;
}
