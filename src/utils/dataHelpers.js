/**
 * Utilitas validasi, ekstraksi data tabel, dan impor/ekspor CSV & Excel.
 */
import * as XLSX from 'xlsx';

export function parseNumericValue(raw) {
  if (raw === null || raw === undefined) return NaN;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : NaN;
  const str = String(raw).trim();
  if (!str) return NaN;
  const normalized = /^-?\d+,\d+$/.test(str) ? str.replace(',', '.') : str;
  const num = Number(normalized);
  return Number.isFinite(num) ? num : NaN;
}

export function extractNumericColumn(rows, colIdx) {
  if (colIdx < 0) return [];
  const out = [];
  for (const row of rows) {
    const val = parseNumericValue(row[colIdx]);
    if (!Number.isNaN(val)) out.push(val);
  }
  return out;
}

export function extractCategoricalColumn(rows, colIdx) {
  if (colIdx < 0) return [];
  const out = [];
  for (const row of rows) {
    const raw = row[colIdx];
    if (raw === null || raw === undefined) continue;
    const str = String(raw).trim();
    if (str !== '') out.push(str);
  }
  return out;
}

export function extractPairedNumeric(rows, colIdxA, colIdxB) {
  const x = [];
  const y = [];
  if (colIdxA < 0 || colIdxB < 0) return { x, y };
  for (const row of rows) {
    const a = parseNumericValue(row[colIdxA]);
    const b = parseNumericValue(row[colIdxB]);
    if (!Number.isNaN(a) && !Number.isNaN(b)) {
      x.push(a);
      y.push(b);
    }
  }
  return { x, y };
}

export function extractPairedCategorical(rows, colIdxA, colIdxB) {
  const a = [];
  const b = [];
  if (colIdxA < 0 || colIdxB < 0) return { a, b };
  for (const row of rows) {
    const va = row[colIdxA] == null ? '' : String(row[colIdxA]).trim();
    const vb = row[colIdxB] == null ? '' : String(row[colIdxB]).trim();
    if (va !== '' && vb !== '') {
      a.push(va);
      b.push(vb);
    }
  }
  return { a, b };
}

export function extractGroupedNumeric(rows, valueColIdx, groupColIdx) {
  const map = new Map();
  if (valueColIdx < 0 || groupColIdx < 0) return [];
  for (const row of rows) {
    const grpRaw = row[groupColIdx];
    const grp = grpRaw == null ? '' : String(grpRaw).trim();
    const num = parseNumericValue(row[valueColIdx]);
    if (grp !== '' && !Number.isNaN(num)) {
      if (!map.has(grp)) map.set(grp, []);
      map.get(grp).push(num);
    }
  }
  return [...map.entries()].map(([name, values]) => ({ name, values }));
}

export function inferColumnTypes(rows, colCount) {
  return Array.from({ length: colCount }, (_, colIdx) => {
    let nonEmpty = 0;
    let numeric = 0;
    for (const row of rows) {
      const raw = row[colIdx];
      if (raw === null || raw === undefined || String(raw).trim() === '') continue;
      nonEmpty += 1;
      if (!Number.isNaN(parseNumericValue(raw))) numeric += 1;
    }
    if (nonEmpty === 0) return 'numerik';
    return numeric / nonEmpty >= 0.8 ? 'numerik' : 'kategorik';
  });
}

export async function parseSpreadsheetFile(file) {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.SheetNames[0];
  if (!firstSheet) throw new Error('File tidak memiliki sheet data.');
  const sheet = workbook.Sheets[firstSheet];
  const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  const nonEmptyRows = matrix.filter((r) => r.some((cell) => String(cell).trim() !== ''));
  if (nonEmptyRows.length < 2) {
    throw new Error('File harus berisi minimal 1 baris header dan 1 baris data.');
  }

  const maxCols = Math.max(...nonEmptyRows.map((r) => r.length));
  const rawHeaders = nonEmptyRows[0];
  const columns = Array.from({ length: maxCols }, (_, i) => {
    const h = rawHeaders[i] == null ? '' : String(rawHeaders[i]).trim();
    return h || `Var${i + 1}`;
  });

  const rows = nonEmptyRows.slice(1).map((r) =>
    Array.from({ length: maxCols }, (_, i) => (r[i] === undefined ? '' : r[i]))
  );

  const types = inferColumnTypes(rows, maxCols);
  return { columns, types, rows };
}

export function exportToCSV(columns, rows, filename = 'ministat-data.csv') {
  const escapeCell = (v) => {
    const s = v == null ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [
    columns.map(escapeCell).join(','),
    ...rows.map((r) => columns.map((_, i) => escapeCell(r[i])).join(',')),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const SAMPLE_DATASET = {
  name: 'Dataset Eksperimen Belajar.xlsx',
  columns: ['Metode', 'PreTest', 'PostTest', 'JamBelajar', 'Predikat'],
  types: ['kategorik', 'numerik', 'numerik', 'numerik', 'kategorik'],
  rows: [
    ['Konvensional', 62, 68, 3.5, 'Cukup'],
    ['Konvensional', 65, 70, 4.0, 'Cukup'],
    ['Konvensional', 58, 66, 3.0, 'Cukup'],
    ['Konvensional', 64, 72, 4.5, 'Baik'],
    ['Konvensional', 60, 67, 3.8, 'Cukup'],
    ['Konvensional', 63, 71, 4.2, 'Baik'],
    ['Hybrid', 64, 78, 5.2, 'Baik'],
    ['Hybrid', 61, 76, 5.0, 'Baik'],
    ['Hybrid', 66, 81, 6.0, 'Baik'],
    ['Hybrid', 63, 79, 5.5, 'Baik'],
    ['Hybrid', 60, 75, 4.8, 'Baik'],
    ['Hybrid', 65, 82, 6.2, 'Sangat Baik'],
    ['Interaktif', 63, 86, 6.8, 'Sangat Baik'],
    ['Interaktif', 61, 84, 6.5, 'Sangat Baik'],
    ['Interaktif', 66, 90, 7.5, 'Sangat Baik'],
    ['Interaktif', 64, 88, 7.0, 'Sangat Baik'],
    ['Interaktif', 62, 85, 6.4, 'Sangat Baik'],
    ['Interaktif', 65, 89, 7.2, 'Sangat Baik'],
  ],
};
