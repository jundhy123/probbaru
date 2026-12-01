/**
 * Regresi Linear Sederhana (Simple Linear Regression: y = b0 + b1*x).
 */
import { rata } from './statDasar.js';
import { fPValue, tPValueTwoTailed } from './distribusi.js';

export function ujiRegresi(x, y, alpha = 0.05) {
  if (!x || !y || x.length !== y.length || x.length < 3) {
    throw new Error('Regresi linear membutuhkan minimal 3 pasangan observasi numerik.');
  }

  const n = x.length;
  const meanX = rata(x);
  const meanY = rata(y);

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

  if (sxx === 0) {
    throw new Error('Variabel prediktor (X) memiliki varian 0 sehingga regresi tidak dapat dihitung.');
  }

  const slope = sxy / sxx;
  const intercept = meanY - slope * meanX;

  const fitted = x.map((xi) => intercept + slope * xi);
  const residuals = y.map((yi, i) => yi - fitted[i]);

  let ssr = 0;
  let sse = 0;
  for (let i = 0; i < n; i++) {
    ssr += Math.pow(fitted[i] - meanY, 2);
    sse += Math.pow(residuals[i], 2);
  }
  const sst = syy;

  const dfReg = 1;
  const dfRes = n - 2;
  const rSquared = sst > 0 ? ssr / sst : 0;
  const adjRSquared = 1 - ((1 - rSquared) * (n - 1)) / dfRes;
  const r = Math.sqrt(Math.max(0, rSquared)) * (slope >= 0 ? 1 : -1);

  const msr = ssr / dfReg;
  const mse = sse / dfRes;
  const seEstimate = Math.sqrt(mse);

  const seSlope = seEstimate / Math.sqrt(sxx);
  const seIntercept = seEstimate * Math.sqrt(1 / n + (meanX * meanX) / sxx);

  const tSlope = seSlope === 0 ? (slope === 0 ? 0 : Infinity) : slope / seSlope;
  const tIntercept = seIntercept === 0 ? (intercept === 0 ? 0 : Infinity) : intercept / seIntercept;

  const pSlope = tPValueTwoTailed(tSlope, dfRes);
  const pIntercept = tPValueTwoTailed(tIntercept, dfRes);

  const fStat = mse === 0 ? (msr === 0 ? 0 : Infinity) : msr / mse;
  const pValue = fPValue(fStat, dfReg, dfRes);

  return {
    metode: 'Simple Linear Regression',
    n,
    meanX,
    meanY,
    intercept,
    slope,
    seIntercept,
    seSlope,
    tIntercept,
    tSlope,
    pIntercept,
    pSlope,
    r,
    rSquared,
    adjRSquared,
    seEstimate,
    ssr,
    sse,
    sst,
    dfReg,
    dfRes,
    msr,
    mse,
    fStat,
    pValue,
    fitted,
    residuals,
    alpha,
    tolakH0: pValue < alpha,
  };
}
