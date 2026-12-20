export const FEATURES = [
  {
    key: 'age',
    label: 'Age',
    type: 'integer',
    min: 29,
    max: 77,
    medicalMin: 1,
    medicalMax: 120,
    step: 1,
    default: '',
    placeholder: 'e.g., 52',
    help: 'Years (training dataset range 29–77).',
  },
  {
    key: 'sex',
    label: 'Sex',
    type: 'select',
    options: [
      { value: 0, label: 'Female' },
      { value: 1, label: 'Male' },
    ],
    default: 0,
  },
  {
    key: 'cp',
    label: 'Chest Pain Type',
    type: 'select',
    options: [
      { value: 0, label: 'Typical angina' },
      { value: 1, label: 'Atypical angina' },
      { value: 2, label: 'Non-anginal pain' },
      { value: 3, label: 'Asymptomatic' },
    ],
    default: 0,
  },
  {
    key: 'trestbps',
    label: 'Resting Blood Pressure',
    type: 'text',
    inputMode: 'numeric',
    min: 94,
    max: 200,
    medicalMin: 40,
    medicalMax: 300,
    default: '',
    placeholder: 'e.g., 120',
    help: 'Systolic (top number only, in mmHg, e.g., 120 from 120/80). Training range 94–200.',
  },
  {
    key: 'chol',
    label: 'Serum Cholesterol',
    type: 'integer',
    min: 126,
    max: 564,
    medicalMin: 50,
    medicalMax: 1000,
    step: 1,
    unit: 'mg/dl',
    default: '',
    placeholder: 'e.g., 212',
    help: 'mg/dl (training dataset range 126–564).',
  },
  {
    key: 'fbs',
    label: 'Fasting Blood Sugar > 120 mg/dl',
    type: 'select',
    options: [
      { value: 0, label: 'No (≤ 120)' },
      { value: 1, label: 'Yes (> 120)' },
    ],
    default: 0,
  },
  {
    key: 'restecg',
    label: 'Resting ECG Results',
    type: 'select',
    options: [
      { value: 0, label: 'Normal' },
      { value: 1, label: 'ST-T wave abnormality' },
      { value: 2, label: 'Left ventricular hypertrophy' },
    ],
    default: 0,
  },
  {
    key: 'thalach',
    label: 'Maximum Heart Rate Achieved',
    type: 'integer',
    min: 71,
    max: 202,
    medicalMin: 30,
    medicalMax: 230,
    step: 1,
    default: '',
    placeholder: 'e.g., 150',
    help: 'Beats per minute (training dataset range 71–202).',
  },
  {
    key: 'exang',
    label: 'Exercise-Induced Angina',
    type: 'select',
    options: [
      { value: 0, label: 'No' },
      { value: 1, label: 'Yes' },
    ],
    default: 0,
  },
  {
    key: 'oldpeak',
    label: 'ST Depression (oldpeak)',
    type: 'number',
    min: 0.0,
    max: 6.2,
    medicalMin: 0,
    medicalMax: 15,
    step: 0.1,
    default: '',
    placeholder: 'e.g., 1.0',
    help: 'ST depression induced by exercise relative to rest (training range 0.0–6.2).',
  },
  {
    key: 'slope',
    label: 'Slope of ST Segment',
    type: 'select',
    options: [
      { value: 0, label: 'Upsloping' },
      { value: 1, label: 'Flat' },
      { value: 2, label: 'Downsloping' },
    ],
    default: 0,
  },
  {
    key: 'ca',
    label: 'Number of Major Vessels',
    type: 'select',
    options: [
      { value: 0, label: '0' },
      { value: 1, label: '1' },
      { value: 2, label: '2' },
      { value: 3, label: '3' },
      { value: 4, label: '4' },
    ],
    default: 0,
  },
  {
    key: 'thal',
    label: 'Thallium Stress Test',
    type: 'select',
    options: [
      { value: 0, label: 'Unknown / 0' },
      { value: 1, label: 'Normal' },
      { value: 2, label: 'Fixed defect' },
      { value: 3, label: 'Reversible defect' },
    ],
    default: 0,
  },
];

export const FEATURE_KEYS = FEATURES.map((feature) => feature.key);

export const TARGET_KEY = 'target';

export const SAMPLE_PATIENT = {
  age: 62,
  sex: 0,
  cp: 0,
  trestbps: 140,
  chol: 268,
  fbs: 0,
  restecg: 0,
  thalach: 160,
  exang: 0,
  oldpeak: 3.6,
  slope: 0,
  ca: 2,
  thal: 2,
};

export function getDefaultFormValues() {
  const values = {};
  for (const feature of FEATURES) {
    values[feature.key] = String(feature.default ?? '');
  }
  return values;
}

export function getSampleFormValues() {
  const values = {};
  for (const feature of FEATURES) {
    values[feature.key] = String(SAMPLE_PATIENT[feature.key]);
  }
  return values;
}
