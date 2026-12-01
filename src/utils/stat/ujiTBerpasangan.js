/**
 * Paired Samples t-test (Uji-t Berpasangan).
 */
import { rata, sd } from './statDasar.js';
import { tCriticalTwoTailed, tPValueOneTailed, tPValueTwoTailed } from './distribusi.js';

export function ujiTBerpasangan(x1, x2, alpha = 0.05, arah = 'two') {
  if (!x1 || !x2 || x1.length !== x2.length || x1.length < 2) {
    throw new Error('Dibutuhkan minimal 2 pasangan data numerik yang lengkap.');
  }

  const n = x1.length;
  const diffs = x1.map((val, idx) => val - x2[idx]);
  const mean1 = rata(x1);
  const mean2 = rata(x2);
  const sd1 = sd(x1);
  const sd2 = sd(x2);
  const meanDiff = rata(diffs);
  const sdDiff = sd(diffs);
  const seDiff = sdDiff / Math.sqrt(n);

  if (seDiff === 0) {
    throw new Error('Simpangan baku selisih pasangan bernilai 0 sehingga uji-t tidak dapat dihitung.');
  }

  const df = n - 1;
  const t = meanDiff / seDiff;

  let pValue;
  if (arah === 'greater') pValue = tPValueOneTailed(t, df, 'greater');
  else if (arah === 'less') pValue = tPValueOneTailed(t, df, 'less');
  else pValue = tPValueTwoTailed(t, df);

  const tCrit = tCriticalTwoTailed(alpha, df);
  const margin = tCrit * seDiff;

  return {
    metode: 'Paired Samples t-Test',
    n,
    mean1,
    mean2,
    sd1,
    sd2,
    meanDiff,
    sdDiff,
    seDiff,
    df,
    t,
    pValue,
    alpha,
    arah,
    ciLow: meanDiff - margin,
    ciHigh: meanDiff + margin,
    cohensD: meanDiff / sdDiff,
    tolakH0: pValue < alpha,
  };
}
