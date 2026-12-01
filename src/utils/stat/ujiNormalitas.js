/**
 * Uji Normalitas Shapiro-Wilk menggunakan algoritma Royston (AS R94).
 */
import { rata } from './statDasar.js';
import { normalCDF, normalInv } from './distribusi.js';

function poly(coeffs, x) {
  let res = coeffs[coeffs.length - 1];
  for (let i = coeffs.length - 2; i >= 0; i--) {
    res = res * x + coeffs[i];
  }
  return res;
}

export function ujiNormalitas(data, alpha = 0.05) {
  if (!data || data.length < 3) {
    throw new Error('Uji Shapiro-Wilk membutuhkan minimal 3 data numerik.');
  }
  if (data.length > 5000) {
    throw new Error('Uji Shapiro-Wilk mendukung maksimal 5.000 observasi.');
  }

  const x = [...data].sort((a, b) => a - b);
  const n = x.length;
  const mean = rata(x);

  let ss = 0;
  for (const v of x) ss += (v - mean) * (v - mean);
  if (ss === 0) {
    throw new Error('Semua nilai data identik (varian = 0), normalitas tidak dapat diuji.');
  }

  const m = new Array(n);
  let mss = 0;
  for (let i = 0; i < n; i++) {
    const val = normalInv((i + 1 - 0.375) / (n + 0.25));
    m[i] = val;
    mss += val * val;
  }

  const a = new Array(n).fill(0);
  if (n === 3) {
    const s = 1 / Math.SQRT2;
    a[0] = -s;
    a[1] = 0;
    a[2] = s;
  } else {
    const u = 1 / Math.sqrt(n);
    const c1 = [0.0, 0.221157, -0.147981, -2.07119, 4.434685, -2.706056];
    const c2 = [0.0, 0.042981, -0.293762, -1.752461, 5.682633, -3.582633];

    a[n - 1] = poly(c1, u) + m[n - 1] / Math.sqrt(mss);
    a[0] = -a[n - 1];

    if (n <= 5) {
      const phi = (mss - 2 * m[n - 1] * m[n - 1]) / (1 - 2 * a[n - 1] * a[n - 1]);
      const sqPhi = Math.sqrt(phi);
      for (let i = 1; i < n - 1; i++) {
        a[i] = m[i] / sqPhi;
      }
    } else {
      a[n - 2] = poly(c2, u) + m[n - 2] / Math.sqrt(mss);
      a[1] = -a[n - 2];
      const phi =
        (mss - 2 * m[n - 1] * m[n - 1] - 2 * m[n - 2] * m[n - 2]) /
        (1 - 2 * a[n - 1] * a[n - 1] - 2 * a[n - 2] * a[n - 2]);
      const sqPhi = Math.sqrt(phi);
      for (let i = 2; i < n - 2; i++) {
        a[i] = m[i] / sqPhi;
      }
    }
  }

  let num = 0;
  for (let i = 0; i < n; i++) {
    num += a[i] * x[i];
  }
  const W = Math.min(1, Math.max(0, (num * num) / ss));

  let pValue;
  if (n === 3) {
    const stqr = Math.asin(Math.sqrt(0.75));
    const pw = (6 / Math.PI) * (Math.asin(Math.sqrt(W)) - stqr);
    pValue = Math.min(1, Math.max(0, pw));
  } else if (n <= 11) {
    const y = Math.log(Math.max(1e-16, 1 - W));
    const gamma = 0.459 * n - 2.273;
    if (gamma <= y) {
      pValue = 0;
    } else {
      const w = -Math.log(gamma - y);
      const mu = -0.0006714 * n * n * n + 0.025054 * n * n - 0.39978 * n + 0.544;
      const sigma = Math.exp(
        -0.0020322 * n * n * n + 0.062767 * n * n - 0.77857 * n + 1.3822
      );
      const z = (w - mu) / sigma;
      pValue = 1 - normalCDF(z);
    }
  } else {
    const y = Math.log(Math.max(1e-16, 1 - W));
    const lnN = Math.log(n);
    const mu = 0.0038915 * lnN * lnN * lnN - 0.083751 * lnN * lnN - 0.31082 * lnN - 1.5861;
    const sigma = Math.exp(0.0030302 * lnN * lnN - 0.082676 * lnN - 0.4803);
    const z = (y - mu) / sigma;
    pValue = 1 - normalCDF(z);
  }

  return {
    metode: 'Shapiro-Wilk Normality Test (Royston)',
    n,
    W,
    pValue: Math.min(1, Math.max(0, pValue)),
    alpha,
    normal: pValue >= alpha,
    tolakH0: pValue < alpha,
  };
}
