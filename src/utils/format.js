/**
 * Pemformatan angka lokal dan p-value untuk tampilan statistik MiniStat.
 */

export function fmt(val, decimals = 4) {
  if (val === null || val === undefined || Number.isNaN(val)) return '-';
  if (!Number.isFinite(val)) return val > 0 ? '∞' : '-∞';
  const rounded = Number(val.toFixed(decimals));
  if (Object.is(rounded, -0)) return (0).toLocaleString('id-ID', { maximumFractionDigits: decimals });
  return rounded.toLocaleString('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

export function fmtFixed(val, decimals = 4) {
  if (val === null || val === undefined || Number.isNaN(val)) return '-';
  if (!Number.isFinite(val)) return val > 0 ? '∞' : '-∞';
  return val.toFixed(decimals).replace('.', ',');
}

export function fmtP(p) {
  if (p === null || p === undefined || Number.isNaN(p)) return '-';
  if (p < 0.0001) return '< 0,0001';
  if (p < 0.001) return '< 0,001';
  return fmtFixed(p, 4);
}

export function fmtPersen(val, decimals = 2) {
  if (val === null || val === undefined || Number.isNaN(val)) return '-';
  return `${fmt(val, decimals)}%`;
}
