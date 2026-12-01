/**
 * Uji Chi-Square Independensi (Tabel Kontingensi).
 */
import { chiSquarePValue } from './distribusi.js';

export function ujiChiSquare(colA, colB, alpha = 0.05) {
  if (!colA || !colB || colA.length !== colB.length || colA.length < 2) {
    throw new Error('Dibutuhkan minimal 2 baris data yang lengkap pada kedua variabel.');
  }

  const rowLabels = [...new Set(colA)].sort();
  const colLabels = [...new Set(colB)].sort();

  if (rowLabels.length < 2 || colLabels.length < 2) {
    throw new Error('Masing-masing variabel harus memiliki minimal 2 kategori unik.');
  }

  const r = rowLabels.length;
  const c = colLabels.length;
  const rowIndex = new Map(rowLabels.map((lbl, i) => [lbl, i]));
  const colIndex = new Map(colLabels.map((lbl, j) => [lbl, j]));

  const observed = Array.from({ length: r }, () => new Array(c).fill(0));
  const rowTotals = new Array(r).fill(0);
  const colTotals = new Array(c).fill(0);
  let total = 0;

  for (let k = 0; k < colA.length; k++) {
    const i = rowIndex.get(colA[k]);
    const j = colIndex.get(colB[k]);
    observed[i][j] += 1;
    rowTotals[i] += 1;
    colTotals[j] += 1;
    total += 1;
  }

  const expected = Array.from({ length: r }, () => new Array(c).fill(0));
  let chi2 = 0;
  let expectedBelow5 = 0;

  for (let i = 0; i < r; i++) {
    for (let j = 0; j < c; j++) {
      const exp = (rowTotals[i] * colTotals[j]) / total;
      expected[i][j] = exp;
      if (exp < 5) expectedBelow5 += 1;
      if (exp > 0) {
        chi2 += Math.pow(observed[i][j] - exp, 2) / exp;
      }
    }
  }

  const df = (r - 1) * (c - 1);
  const pValue = chiSquarePValue(chi2, df);
  const minDim = Math.min(r - 1, c - 1);
  const cramersV = minDim > 0 ? Math.sqrt(chi2 / (total * minDim)) : 0;

  return {
    metode: 'Chi-Square Test of Independence',
    total,
    rowLabels,
    colLabels,
    observed,
    expected,
    rowTotals,
    colTotals,
    chi2,
    df,
    pValue,
    cramersV,
    expectedBelow5,
    totalCells: r * c,
    alpha,
    tolakH0: pValue < alpha,
  };
}
