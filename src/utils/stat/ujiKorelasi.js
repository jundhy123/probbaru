/**
 * Uji Korelasi Pearson (Pearson Product-Moment Correlation).
 */
import { rata, sd } from './statDasar.js';
import { normalInv, tPValueOneTailed, tPValueTwoTailed } from './distribusi.js';

function interpretasiKorelasi(r) {
  const absR = Math.abs(r);
  if (absR >= 0.8) return 'Sangat Kuat';
  if (absR >= 0.6) return 'Kuat';
  if (absR >= 0.4) return 'Sedang';
  if (absR >= 0.2) return 'Lemah';
  return 'Sangat Lemah / Tidak Berkorelasi';
}

export function ujiKorelasi(x, y, alpha = 0.05, arah = 'two') {
  if (!x || !y || x.length !== y.length || x.length < 3) {
    throw new Error('Dibutuhkan minimal 3 pasangan observasi numerik yang valid.');
  }

  const n = x.length;
  const meanX = rata(x);
  const meanY = rata(y);
  const sdX = sd(x);
  const sdY = sd(y);

  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - meanX;
    const dy = y[i] - meanY;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }

  if (sxx === 0 || syy === 0) {
    throw new Error('Salah satu variabel memiliki varian 0 sehingga korelasi tidak terdefinisi.');
  }

  const r = Math.min(1, Math.max(-1, sxy / Math.sqrt(sxx * syy)));
  const rSquared = r * r;
  const cov = sxy / (n - 1);
  const df = n - 2;

  const t = Math.abs(r) >= 1 ? (r > 0 ? Infinity : -Infinity) : r * Math.sqrt(df / (1 - rSquared));

  let pValue;
  if (arah === 'greater') pValue = tPValueOneTailed(t, df, 'greater');
  else if (arah === 'less') pValue = tPValueOneTailed(t, df, 'less');
  else pValue = tPValueTwoTailed(t, df);

  // Interval kepercayaan Fisher's Z
  let ciLow = r;
  let ciHigh = r;
  if (n > 3 && Math.abs(r) < 1) {
    const zr = 0.5 * Math.log((1 + r) / (1 - r));
    const seZ = 1 / Math.sqrt(n - 3);
    const zCrit = normalInv(1 - alpha / 2);
    ciLow = Math.tanh(zr - zCrit * seZ);
    ciHigh = Math.tanh(zr + zCrit * seZ);
  }

  return {
    metode: 'Pearson Product-Moment Correlation',
    n,
    meanX,
    meanY,
    sdX,
    sdY,
    cov,
    r,
    rSquared,
    df,
    t,
    pValue,
    alpha,
    arah,
    ciLow,
    ciHigh,
    kekuatan: interpretasiKorelasi(r),
    tolakH0: pValue < alpha,
  };
}
