export default function PredictionResult({ result, warnings }) {
  return (
    <div className="result-panel">
      {warnings.length > 0 ? (
        <div className="warning-banner" role="alert">
          <strong>Outside training data range</strong>
          <ul>
            {warnings.map((warning) => (
              <li key={warning.field}>{warning.message}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {!result ? (
        <div className="result-empty">
          <div className="result-empty-icon" aria-hidden="true">
            ♥
          </div>
          <h2>Prediction result</h2>
          <p>
            Fill in the patient details and select <strong>Predict risk</strong> to see
            the model&apos;s assessment.
          </p>
        </div>
      ) : (
        <div
          className={`result-card ${result.prediction === 1 ? 'result-high' : 'result-low'}`}
          aria-live="polite"
        >
          <span className="result-eyebrow">Model prediction</span>
          <h2>{result.label}</h2>
          <div className="probability-row">
            <span className="probability-value">{(result.probability * 100).toFixed(1)}%</span>
            <span className="probability-caption">estimated probability of heart disease</span>
          </div>
          <div
            className="confidence-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Number((result.probability * 100).toFixed(1))}
            aria-label="Estimated probability of heart disease"
          >
            <div
              className="confidence-fill"
              style={{ width: `${(result.probability * 100).toFixed(1)}%` }}
            />
          </div>
          <p className="result-note">
            A probability of 50% or higher is classified as higher likelihood (1);
            below 50% is classified as lower likelihood (0).
          </p>
        </div>
      )}
    </div>
  );
}
