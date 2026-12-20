import { useCallback, useState } from 'react';
import Disclaimer from './components/Disclaimer.jsx';
import ModelStatsBar from './components/ModelStatsBar.jsx';
import PatientForm from './components/PatientForm.jsx';
import PredictionResult from './components/PredictionResult.jsx';
import {
  getDefaultFormValues,
  getSampleFormValues,
} from './config/features.js';
import { useHeartModel } from './hooks/useHeartModel.js';
import { validateInput } from './validation/validateInput.js';

export default function App() {
  const { status, data, error, predict } = useHeartModel();
  const [values, setValues] = useState(getDefaultFormValues);
  const [errors, setErrors] = useState({});
  const [warnings, setWarnings] = useState([]);
  const [result, setResult] = useState(null);

  const handleChange = useCallback((key, value) => {
    setValues((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => {
      if (!(key in previous)) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
  }, []);

  const handleSubmit = useCallback(
    (event) => {
      event.preventDefault();
      if (status !== 'ready' || !data) return;
      const validation = validateInput(values, data.ranges);
      setErrors(validation.errors);
      setWarnings(validation.warnings);
      if (Object.keys(validation.errors).length > 0) {
        setResult(null);
        return;
      }
      setResult(predict(validation.cleaned));
    },
    [data, predict, status, values],
  );

  const handleReset = useCallback(() => {
    setValues(getDefaultFormValues());
    setErrors({});
    setWarnings([]);
    setResult(null);
  }, []);

  const handleLoadSample = useCallback(() => {
    setValues(getSampleFormValues());
    setErrors({});
    setWarnings([]);
    setResult(null);
  }, []);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-badge">In-browser logistic regression</div>
        <h1>Heart Disease Risk Prediction</h1>
      </header>

      <main className="app-main">
        <ModelStatsBar status={status} data={data} error={error} />

        <div className="workspace">
          <section className="card form-card">
            <PatientForm
              values={values}
              errors={errors}
              onChange={handleChange}
              onSubmit={handleSubmit}
              onReset={handleReset}
              onLoadSample={handleLoadSample}
              disabled={status !== 'ready'}
            />
          </section>

          <aside className="card result-card-shell">
            <PredictionResult result={result} warnings={warnings} />
          </aside>
        </div>

        <Disclaimer />
      </main>
    </div>
  );
}
