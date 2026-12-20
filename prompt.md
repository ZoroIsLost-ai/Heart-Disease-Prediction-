# Prompt: Build a Pure React (Zero-Backend) Heart Disease Prediction Web App

Create a clean, self-contained **React web application** (Vite + React, **NO backend server**) inside a new `webapp/` folder in this repository (`Heart-Disease-Prediction-/webapp/`) that loads the existing `Heart-Disease-Prediction-/heart.csv` dataset directly on the client, trains a Logistic Regression model in the browser, and predicts heart disease risk with clean, modular system design.

Ignore `heart-checkpoint.csv` (it is an exact duplicate of `heart.csv`).

> **Architectural note (why no server is needed):**
> - Because browsers cannot read arbitrary paths on disk (like `../heart.csv`) for security reasons, keep `Heart-Disease-Prediction-/heart.csv` as the **single source of truth** and have Vite load it cleanly at build/dev time (e.g., via a `predev`/`prebuild` script that copies `../heart.csv` into `webapp/public/data/heart.csv`, or Vite's static asset import `?raw`). Do **not** hardcode `C:\Users\nisha\...` and do **not** run a separate Go/Python/Node API server.
>
> **Tip for running this prompt efficiently:**
> - Confirm `node -v` and `npm -v` work before starting.
> - For best results, run this in **2 passes**:
>   1. **Pass 1 (Core Engine + Tests):** Build the data loader, preprocessing, Logistic Regression engine, validator, and unit tests (`npm test`).
>   2. **Pass 2 (UI Layer):** Build the React form, result panel, warnings, disclaimer, and responsive styling on top of the tested engine.

---

## 1. System Design & Folder Architecture

Follow strict separation of concerns — keep ML math, CSV parsing, validation, and UI completely decoupled inside `webapp/src/`:

```text
webapp/
├── package.json              # Includes predev/prebuild copy of ../heart.csv (single source of truth)
├── vite.config.js
├── public/
│   └── data/heart.csv        # Synced automatically from ../heart.csv (or imported via ?raw)
├── src/
│   ├── main.jsx
│   ├── App.jsx               # High-level layout & state orchestration only
│   ├── App.css               # Clean, responsive design tokens & styles
│   ├── config/
│   │   └── features.js       # Single schema describing all 13 features (labels, types, allowed codes, dataset ranges, medical bounds, defaults)
│   ├── data/
│   │   ├── csvLoader.js      # Fetches/parses heart.csv, validates columns & numeric types
│   │   └── preprocess.js     # Deduplication (1,025 -> 302 rows), stratified 80/20 split (seeded PRNG), z-score StandardScaler fitted on train only
│   ├── ml/
│   │   ├── logisticRegression.js  # Pure JS Logistic Regression (sigmoid, gradient descent, convergence tracking, predict, predictProba)
│   │   └── metrics.js        # Accuracy, precision, recall, confusion matrix
│   ├── validation/
│   │   └── validateInput.js  # Pure validator returning { cleaned, errors, warnings }
│   ├── services/
│   │   └── predictionService.js   # Facade combining loader -> preprocess -> train -> evaluate -> predict (cached after init)
│   ├── hooks/
│   │   └── useHeartModel.js  # React hook managing loading/ready/error lifecycle and exposing predict()
│   └── components/
│       ├── ModelStatsBar.jsx     # Shows train accuracy, test accuracy, record count (302), convergence status
│       ├── PatientForm.jsx       # Schema-driven form generated/validated from config/features.js
│       ├── PredictionResult.jsx  # Result card, probability %, confidence bar, out-of-range warnings
│       └── Disclaimer.jsx        # Educational disclaimer + dataset blood-pressure correlation note
└── tests/
    ├── preprocess.test.js
    ├── validation.test.js
    └── model.test.js
```

**Data flow (unidirectional):**
`heart.csv` → `csvLoader` → `preprocess` (dedup + stratified split + scale on train) → `logisticRegression` (train & evaluate) → cached in `predictionService` → exposed via `useHeartModel` hook → `PatientForm` submits raw input → `validateInput` → `predictionService.predict()` → `PredictionResult`.

---

## 2. Data, Preprocessing & In-Browser ML Requirements

- **CSV Loading (`csvLoader.js`):** Parse all 14 columns (`age, sex, cp, trestbps, chol, fbs, restecg, thalach, exang, oldpeak, slope, ca, thal, target`) cleanly with zero heavy libraries. Fail gracefully with a clear UI error if the CSV cannot be loaded or is malformed.
- **Deduplication (`preprocess.js`):** Remove exact duplicate rows so **1,025 rows** become **302 unique rows**.
- **Train/Test Split:** Stratified 80% training / 20% test split using a **deterministic seeded PRNG** (reproducible metrics on every reload).
- **Feature Scaling:** Z-score normalization (`(x - mean) / std`), fitted **only** on the training split (guard against `std === 0`). Reuse the exact same `mean`/`std` at prediction time.
- **Model (`logisticRegression.js`):**
  - Implement binary Logistic Regression via batch gradient descent with configurable learning rate, max iterations, and optional L2 regularization / early stopping.
  - Ensure the model converges cleanly (no NaN/Infinity weights).
  - Return both class label (`0` or `1`) and probability (`0.0` to `1.0`).
- **Evaluation (`metrics.js`):** Compute both **training accuracy** and **test accuracy** (plus confusion matrix or precision/recall if helpful) right after training in the browser.

---

## 3. Feature Schema & Form Fields (`config/features.js` + `PatientForm.jsx`)

Drive labels, inputs, dropdown options, and validation rules from **one shared config** (`config/features.js`):

1. `age` — Integer input (dataset range: `29–77`).
2. `sex` — Dropdown: `0` = Female, `1` = Male.
3. `cp` (Chest Pain Type) — Dropdown:
   - `0` = Typical angina
   - `1` = Atypical angina
   - `2` = Non-anginal pain
   - `3` = Asymptomatic
4. `trestbps` (Resting Blood Pressure) — Text input with numeric keypad (`inputMode="numeric"`), clearly labeled *"Systolic (top number only, in mmHg, e.g., 120 from 120/80)"* (dataset range: `94–200`). *(Using text input lets the app catch `"120/80"` cleanly and show a helpful error.)*
5. `chol` (Serum Cholesterol, mg/dl) — Number input (dataset range: `126–564`).
6. `fbs` (Fasting Blood Sugar > 120 mg/dl) — Dropdown: `0` = No (≤ 120), `1` = Yes (> 120).
7. `restecg` (Resting ECG Results) — Dropdown:
   - `0` = Normal
   - `1` = ST-T wave abnormality
   - `2` = Left ventricular hypertrophy
8. `thalach` (Maximum Heart Rate Achieved) — Number input (dataset range: `71–202`).
9. `exang` (Exercise-Induced Angina) — Dropdown: `0` = No, `1` = Yes.
10. `oldpeak` (ST Depression) — Decimal number input (`step="0.1"`, dataset range: `0.0–6.2`).
11. `slope` (Slope of ST Segment) — Dropdown: `0` = Upsloping, `1` = Flat, `2` = Downsloping. *(Note: `README.md` does not explicitly map numeric codes to labels — verify encoding if needed.)*
12. `ca` (Number of Major Vessels) — Dropdown/integer: `0`, `1`, `2`, `3`, `4` (all values present in `heart.csv`).
13. `thal` (Thallium Stress Test) — Dropdown: `0` = Unknown/0 (present in `heart.csv`), `1` = Normal, `2` = Fixed defect, `3` = Reversible defect.

---

## 4. Validation & Edge-Case Handling (`validation/validateInput.js`)

Implement **pure, testable validation** (returning `{ cleaned, errors, warnings }`):

- **Hard Errors (block prediction):**
  - Blank, non-numeric, `NaN`, or `Infinity` inputs.
  - Wrong formats (e.g., `"120/80"` for `trestbps` → return a friendly message asking for only the top systolic number).
  - Invalid dropdown codes not in the dataset's allowed values.
  - Medically impossible numbers (e.g., negative values, `trestbps` of `0` or `1000`, `chol` of `0`).
- **Soft Warnings (still predict, show prominent warning banner):**
  - Values that are medically plausible but **outside the training dataset's observed range** (computed dynamically from the loaded CSV, e.g., `trestbps = 85` or `210` when the CSV range is `94–200`). State clearly that the model is extrapolating beyond the training data.
- Preserve the user's entered values after submission or on validation errors, and include a **Reset** button.

---

## 5. Output Display & Disclaimer

- Show the prediction clearly: **"Higher likelihood of Heart Disease (1)"** or **"Lower likelihood of Heart Disease (0)"**, along with the predicted **probability %** and a visual confidence bar.
- Show **model training status** on startup, then display `ModelStatsBar`: **training accuracy**, **test accuracy**, and **dataset size (`302 unique records`)**.
- Show a clear disclaimer: *This tool is for educational/demonstration purposes only and is not medical advice.*
- Include a brief note explaining that in this small dataset, resting blood pressure (`trestbps`) has a slight negative correlation with `target` (`-0.146`), which can cause counterintuitive effects for extreme inputs.
- Optional bonus (clean & useful): allow the user to click **"Load sample patient"** to autofill the notebook's example (`62, 0, 0, 140, 268, 0, 0, 160, 0, 3.6, 0, 2, 2`).

---

## 6. Deliverables & Verification

- Clean Vite + React project inside `webapp/` following the folder architecture above, with **zero backend servers** and minimal dependencies (e.g., `react`, `react-dom`, `vite`, and `vitest` for tests).
- Unit tests covering:
  - CSV parsing and deduplication (`1,025` → `302` unique rows).
  - Input validation (`"120/80"`, blanks, impossible values, invalid enum codes, out-of-range warnings).
  - Scaling (zero mean / unit std on train set) and prediction bounds (`0 <= probability <= 1`, no `NaN`).
  - Sanity check on the notebook's sample patient: `62, 0, 0, 140, 268, 0, 0, 160, 0, 3.6, 0, 2, 2` (the Python notebook predicted `0`).
- Run tests (`npm test`) and production build (`npm run build`) inside `webapp/` and verify both pass cleanly.
- Provide exact run instructions (`cd webapp && npm install && npm run dev` and the `localhost` URL).
