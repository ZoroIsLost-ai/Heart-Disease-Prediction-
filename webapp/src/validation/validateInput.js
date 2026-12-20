import { FEATURES } from '../config/features.js';

const NUMBER_PATTERN = /^[+-]?(\d+\.?\d*|\.\d+)$/;

function isBlank(raw) {
  return raw === undefined || raw === null || String(raw).trim() === '';
}

function validateSelect(feature, raw, errors, cleaned) {
  if (isBlank(raw)) {
    errors[feature.key] = `${feature.label} is required.`;
    return;
  }
  const text = String(raw).trim();
  const number = Number(text);
  const allowed = feature.options.map((option) => option.value);
  if (!NUMBER_PATTERN.test(text) || !Number.isFinite(number) || !allowed.includes(number)) {
    errors[feature.key] = `Select a valid option for ${feature.label}.`;
    return;
  }
  cleaned[feature.key] = number;
}

function validateNumeric(feature, raw, errors, warnings, cleaned, ranges) {
  if (isBlank(raw)) {
    errors[feature.key] = `${feature.label} is required.`;
    return;
  }
  const text = String(raw).trim();
  if (feature.key === 'trestbps' && text.includes('/')) {
    errors[feature.key] =
      'Enter only the top (systolic) number, e.g., 120 from 120/80.';
    return;
  }
  if (!NUMBER_PATTERN.test(text)) {
    errors[feature.key] = `Enter a valid number for ${feature.label}.`;
    return;
  }
  const value = Number(text);
  if (!Number.isFinite(value)) {
    errors[feature.key] = `Enter a finite number for ${feature.label}.`;
    return;
  }
  if (feature.type === 'integer' && !Number.isInteger(value)) {
    errors[feature.key] = `Enter a whole number for ${feature.label}.`;
    return;
  }
  if (feature.medicalMin !== undefined && value < feature.medicalMin) {
    errors[feature.key] = `${feature.label} must be at least ${feature.medicalMin}.`;
    return;
  }
  if (feature.medicalMax !== undefined && value > feature.medicalMax) {
    errors[feature.key] = `${feature.label} must be at most ${feature.medicalMax}.`;
    return;
  }

  cleaned[feature.key] = value;

  const range = ranges?.[feature.key] ?? { min: feature.min, max: feature.max };
  if (range && Number.isFinite(range.min) && Number.isFinite(range.max)) {
    if (value < range.min || value > range.max) {
      warnings.push({
        field: feature.key,
        label: feature.label,
        value,
        range,
        message: `${feature.label} (${value}) is outside the training dataset range (${range.min}–${range.max}). The model is extrapolating beyond the training data.`,
      });
    }
  }
}

export function validateInput(values, ranges) {
  const errors = {};
  const warnings = [];
  const cleaned = {};

  for (const feature of FEATURES) {
    const raw = values?.[feature.key];
    if (feature.type === 'select') {
      validateSelect(feature, raw, errors, cleaned);
    } else {
      validateNumeric(feature, raw, errors, warnings, cleaned, ranges);
    }
  }

  return { cleaned, errors, warnings };
}
