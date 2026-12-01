/**
 * Independent Samples t-test menggunakan metode Welch (tidak mengasumsikan varian sama).
 */
import { rata, sd, varian } from './statDasar.js';
import { tCriticalTwoTailed, tPValueOneTailed, tPValueTwoTailed } from './distribusi.js';

export function ujiTIndependen(group1, group2, alpha = 0.05, arah = 'two') {
  if (!group1 || group1.length < 2 || !group2 || group2.length < 2) {
    throw new Error('Setiap kelompok harus memiliki minimal 2 data numerik yang valid.');
  }

  const n1 = group1.length;
  const n2 = group2.length;
  const mean1 = rata(group1);
  const mean2 = rata(group2);
  const var1 = varian(group1);
  const var2 = varian(group2);
  const sd1 = sd(group1);
  const sd2 = sd(group2);

  const se1 = var1 / n1;
  const se2 = var2 / n2;
  const seDiff = Math.sqrt(se1 + se2);

  if (seDiff === 0) {
    throw new Error('Standar error gabungan bernilai 0 sehingga uji-t Welch tidak dapat dihitung.');
  }

  const meanDiff = mean1 - mean2;
  const t = meanDiff / seDiff;

  // Derajat bebas Welch-Satterthwaite
  const df =
    Math.pow(se1 + se2, 2) /
    (Math.pow(se1, 2) / (n1 - 1) + Math.pow(se2, 2) / (n2 - 1));

  let pValue;
  if (arah === 'greater') pValue = tPValueOneTailed(t, df, 'greater');
  else if (arah === 'less') pValue = tPValueOneTailed(t, df, 'less');
  else pValue = tPValueTwoTailed(t, df);

  const tCrit = tCriticalTwoTailed(alpha, df);
  const margin = tCrit * seDiff;
  const pooledSD = Math.sqrt(((n1 - 1) * var1 + (n2 - 1) * var2) / (n1 + n2 - 2));

  return {
    metode: "Independent Samples t-Test (Welch's Method)",
    n1,
    n2,
    mean1,
    mean2,
    sd1,
    sd2,
    var1,
    var2,
    meanDiff,
    seDiff,
    df,
    t,
    pValue,
    alpha,
    arah,
    ciLow: meanDiff - margin,
    ciHigh: meanDiff + margin,
    cohensD: pooledSD ? meanDiff / pooledSD : NaN,
    tolakH0: pValue < alpha,
  };
}
