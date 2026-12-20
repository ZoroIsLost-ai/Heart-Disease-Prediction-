import { FEATURES } from '../config/features.js';

function FieldControl({ feature, value, onChange, hasError, disabled }) {
  const id = `field-${feature.key}`;
  const errorId = `${id}-error`;
  const helpId = `${id}-help`;

  if (feature.type === 'select') {
    return (
      <select
        id={id}
        name={feature.key}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(feature.key, event.target.value)}
        aria-invalid={hasError}
        aria-describedby={hasError ? errorId : undefined}
      >
        {feature.options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  }

  const isNumberInput = feature.type === 'integer' || feature.type === 'number';
  return (
    <input
      id={id}
      name={feature.key}
      type={isNumberInput ? 'number' : 'text'}
      inputMode={feature.inputMode ?? (isNumberInput ? 'numeric' : undefined)}
      step={feature.step}
      value={value}
      disabled={disabled}
      placeholder={feature.placeholder}
      onChange={(event) => onChange(feature.key, event.target.value)}
      aria-invalid={hasError}
      aria-describedby={hasError ? errorId : feature.help ? helpId : undefined}
      autoComplete="off"
    />
  );
}

export default function PatientForm({
  values,
  errors,
  onChange,
  onSubmit,
  onReset,
  onLoadSample,
  disabled,
}) {
  return (
    <form className="patient-form" onSubmit={onSubmit} noValidate>
      <div className="form-header">
        <h2>Patient details</h2>
        <p>All 13 clinical features are scored by the in-browser model.</p>
      </div>

      <div className="form-grid">
        {FEATURES.map((feature) => {
          const id = `field-${feature.key}`;
          const error = errors[feature.key];
          return (
            <div
              className={`field${error ? ' field-invalid' : ''}${feature.type === 'select' ? '' : ''}`}
              key={feature.key}
            >
              <label htmlFor={id}>
                {feature.label}
                {feature.unit ? <span className="unit"> ({feature.unit})</span> : null}
              </label>
              <FieldControl
                feature={feature}
                value={values[feature.key] ?? ''}
                onChange={onChange}
                hasError={Boolean(error)}
                disabled={disabled}
              />
              {feature.help ? (
                <p className="field-help" id={`${id}-help`}>
                  {feature.help}
                </p>
              ) : null}
              {error ? (
                <p className="field-error" id={`${id}-error`} role="alert">
                  {error}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="form-actions">
        <button className="btn btn-primary" type="submit" disabled={disabled}>
          Predict risk
        </button>
        <button className="btn btn-secondary" type="button" onClick={onLoadSample}>
          Load sample patient
        </button>
        <button className="btn btn-ghost" type="button" onClick={onReset}>
          Reset
        </button>
      </div>
    </form>
  );
}
