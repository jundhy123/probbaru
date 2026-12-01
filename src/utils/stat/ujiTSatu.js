/**
 * One Sample t-test (Uji-t Satu Sampel).
 */
import { rata, sd, se } from './statDasar.js';
import { tCriticalTwoTailed, tPValueOneTailed, tPValueTwoTailed } from './distribusi.js';

export function ujiTSatu(data, mu0 = 0, alpha = 0.05, arah = 'two') {
  if (!data || data.length < 2) {
    throw new Error('Minimal dibutuhkan 2 observasi numerik yang valid.');
  }

  const n = data.length;
  const mean = rata(data);
  const s = sd(data);
  const stdErr = se(data);
  const df = n - 1;
  const meanDiff = mean - mu0;

  if (stdErr === 0) {
    throw new Error('Simpangan baku bernilai 0 sehingga uji-t tidak dapat dihitung.');
  }

  const t = meanDiff / stdErr;
  let pValue;
  if (arah === 'greater') pValue = tPValueOneTailed(t, df, 'greater');
  else if (arah === 'less') pValue = tPValueOneTailed(t, df, 'less');
  else pValue = tPValueTwoTailed(t, df);

  const tCrit = tCriticalTwoTailed(alpha, df);
  const margin = tCrit * stdErr;

  return {
    metode: 'One-Sample t-Test',
    n,
    mu0,
    mean,
    sd: s,
    se: stdErr,
    meanDiff,
    df,
    t,
    pValue,
    alpha,
    arah,
    ciLow: meanDiff - margin,
    ciHigh: meanDiff + margin,
    cohensD: meanDiff / s,
    tolakH0: pValue < alpha,
  };
}
