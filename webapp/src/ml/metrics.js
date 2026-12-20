export function confusionMatrix(yTrue, yPred) {
  let tp = 0;
  let tn = 0;
  let fp = 0;
  let fn = 0;
  for (let i = 0; i < yTrue.length; i += 1) {
    const actual = yTrue[i] === 1 ? 1 : 0;
    const predicted = yPred[i] === 1 ? 1 : 0;
    if (predicted === 1 && actual === 1) tp += 1;
    else if (predicted === 0 && actual === 0) tn += 1;
    else if (predicted === 1 && actual === 0) fp += 1;
    else fn += 1;
  }
  return { tp, tn, fp, fn };
}

export function accuracy(yTrue, yPred) {
  if (yTrue.length === 0) return 0;
  const { tp, tn } = confusionMatrix(yTrue, yPred);
  return (tp + tn) / yTrue.length;
}

export function precision(yTrue, yPred) {
  const { tp, fp } = confusionMatrix(yTrue, yPred);
  return tp + fp === 0 ? 0 : tp / (tp + fp);
}

export function recall(yTrue, yPred) {
  const { tp, fn } = confusionMatrix(yTrue, yPred);
  return tp + fn === 0 ? 0 : tp / (tp + fn);
}

export function computeMetrics(yTrue, yPred) {
  const matrix = confusionMatrix(yTrue, yPred);
  return {
    accuracy: accuracy(yTrue, yPred),
    precision: precision(yTrue, yPred),
    recall: recall(yTrue, yPred),
    confusionMatrix: matrix,
  };
}
