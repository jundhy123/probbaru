/**
 * One-Way ANOVA (Analisis Varians Satu Arah).
 */
import { rata, sd, varian } from './statDasar.js';
import { fPValue } from './distribusi.js';

export function ujiAnova(groups, alpha = 0.05) {
  const validGroups = (groups || []).filter((g) => g.values && g.values.length >= 2);
  if (validGroups.length < 2) {
    throw new Error('Dibutuhkan minimal 2 kelompok dengan masing-masing minimal 2 data numerik.');
  }

  const k = validGroups.length;
  const allValues = validGroups.flatMap((g) => g.values);
  const N = allValues.length;
  const grandMean = rata(allValues);

  let ssb = 0;
  let ssw = 0;

  const groupStats = validGroups.map((g) => {
    const n = g.values.length;
    const mean = rata(g.values);
    const s = sd(g.values);
    const v = varian(g.values);
    ssb += n * Math.pow(mean - grandMean, 2);
    for (const x of g.values) {
      ssw += Math.pow(x - mean, 2);
    }
    return {
      name: g.name,
      n,
      mean,
      sd: s,
      varian: v,
      min: Math.min(...g.values),
      max: Math.max(...g.values),
    };
  });

  const sst = ssb + ssw;
  const dfB = k - 1;
  const dfW = N - k;
  const dfT = N - 1;

  if (dfW <= 0) {
    throw new Error('Derajat bebas galat (N - k) harus lebih besar dari 0.');
  }

  const msb = ssb / dfB;
  const msw = ssw / dfW;
  const fStat = msw === 0 ? (msb === 0 ? 0 : Infinity) : msb / msw;
  const pValue = fPValue(fStat, dfB, dfW);
  const etaSquared = sst > 0 ? ssb / sst : 0;

  return {
    metode: 'One-Way ANOVA',
    k,
    N,
    grandMean,
    ssb,
    ssw,
    sst,
    dfB,
    dfW,
    dfT,
    msb,
    msw,
    fStat,
    pValue,
    etaSquared,
    alpha,
    groupStats,
    tolakH0: pValue < alpha,
  };
}
