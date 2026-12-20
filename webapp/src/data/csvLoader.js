export const EXPECTED_COLUMNS = [
  'age',
  'sex',
  'cp',
  'trestbps',
  'chol',
  'fbs',
  'restecg',
  'thalach',
  'exang',
  'oldpeak',
  'slope',
  'ca',
  'thal',
  'target',
];

const NUMBER_PATTERN = /^[+-]?(\d+\.?\d*|\.\d+)$/;

export function parseCsv(text) {
  if (typeof text !== 'string' || text.trim() === '') {
    throw new Error('The heart dataset is empty or could not be read.');
  }

  const lines = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '');

  if (lines.length < 2) {
    throw new Error('The heart dataset must contain a header and at least one data row.');
  }

  const header = lines[0].split(',').map((cell) => cell.trim());
  if (
    header.length !== EXPECTED_COLUMNS.length ||
    EXPECTED_COLUMNS.some((column, index) => header[index] !== column)
  ) {
    throw new Error(
      `Malformed CSV header. Expected columns: ${EXPECTED_COLUMNS.join(', ')}.`,
    );
  }

  const rows = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cells = lines[i].split(',').map((cell) => cell.trim());
    if (cells.length !== EXPECTED_COLUMNS.length) {
      throw new Error(
        `Malformed CSV row ${i + 1}: expected ${EXPECTED_COLUMNS.length} values but found ${cells.length}.`,
      );
    }

    const row = {};
    for (let j = 0; j < EXPECTED_COLUMNS.length; j += 1) {
      const column = EXPECTED_COLUMNS[j];
      const raw = cells[j];
      if (!NUMBER_PATTERN.test(raw)) {
        throw new Error(`Malformed CSV row ${i + 1}: "${column}" value "${raw}" is not numeric.`);
      }
      const value = Number(raw);
      if (!Number.isFinite(value)) {
        throw new Error(`Malformed CSV row ${i + 1}: "${column}" value is not finite.`);
      }
      row[column] = value;
    }
    rows.push(row);
  }

  return rows;
}

export async function loadCsvFromUrl(url) {
  let response;
  try {
    response = await fetch(url);
  } catch (error) {
    throw new Error(`Could not load the heart dataset from ${url}: ${error.message}`);
  }
  if (!response.ok) {
    throw new Error(`Could not load the heart dataset (HTTP ${response.status}).`);
  }
  return parseCsv(await response.text());
}

export async function loadHeartCsv() {
  const base = import.meta.env?.BASE_URL ?? '/';
  const url = `${base}data/heart.csv`;
  return loadCsvFromUrl(url);
}
