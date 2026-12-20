const percent = (value) => `${(value * 100).toFixed(1)}%`;

export default function ModelStatsBar({ status, data, error }) {
  if (status === 'loading') {
    return (
      <div className="stats-bar stats-bar-loading" role="status" aria-live="polite">
        <span className="spinner" aria-hidden="true" />
        <span>Loading dataset and training logistic regression in your browser…</span>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="stats-bar stats-bar-error" role="alert">
        <strong>Model failed to initialize:</strong> {error}
      </div>
    );
  }

  const { stats } = data;
  return (
    <div className="stats-bar" aria-label="Model training summary">
      <div className="stat">
        <span className="stat-label">Dataset</span>
        <span className="stat-value">{stats.uniqueCount} unique records</span>
        <span className="stat-hint">{stats.rawCount} rows deduplicated</span>
      </div>
      <div className="stat">
        <span className="stat-label">Training accuracy</span>
        <span className="stat-value">{percent(stats.trainAccuracy)}</span>
        <span className="stat-hint">{stats.trainSize} patients</span>
      </div>
      <div className="stat">
        <span className="stat-label">Test accuracy</span>
        <span className="stat-value">{percent(stats.testAccuracy)}</span>
        <span className="stat-hint">{stats.testSize} held-out patients</span>
      </div>
      <div className="stat">
        <span className="stat-label">Convergence</span>
        <span className="stat-value">
          {stats.converged ? 'Converged' : 'Stopped at limit'}
        </span>
        <span className="stat-hint">{stats.iterations} iterations</span>
      </div>
    </div>
  );
}
