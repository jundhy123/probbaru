/**
 * Rumus statistik dasar: jumlah, rata-rata, median, modus, varian, simpangan baku,
 * kuartil, IQR, skewness, kurtosis, dan pembentuk tabel frekuensi.
 */

export const jumlah = (a) => a.reduce((s, v) => s + v, 0);

export const rata = (a) => (a.length ? jumlah(a) / a.length : NaN);

export const median = (a) => {
  if (!a.length) return NaN;
  const s = [...a].sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export const modus = (a) => {
  if (!a.length) return [];
  const freq = new Map();
  let maxFreq = 0;
  for (const v of a) {
    const c = (freq.get(v) || 0) + 1;
    freq.set(v, c);
    if (c > maxFreq) maxFreq = c;
  }
  if (maxFreq <= 1) return [];
  const modes = [];
  for (const [v, c] of freq.entries()) {
    if (c === maxFreq) modes.push(v);
  }
  return modes.sort((x, y) => x - y);
};

export const varian = (a) => {
  if (a.length < 2) return NaN;
  const m = rata(a);
  let s = 0;
  for (const v of a) s += (v - m) * (v - m);
  return s / (a.length - 1);
};

export const sd = (a) => {
  const v = varian(a);
  return Number.isNaN(v) ? NaN : Math.sqrt(v);
};

export const se = (a) => {
  const s = sd(a);
  return Number.isNaN(s) ? NaN : s / Math.sqrt(a.length);
};

export const minVal = (a) => (a.length ? Math.min(...a) : NaN);

export const maxVal = (a) => (a.length ? Math.max(...a) : NaN);

export const range = (a) => (a.length ? maxVal(a) - minVal(a) : NaN);

export const kuartil = (a, q) => {
  if (!a.length) return NaN;
  const s = [...a].sort((x, y) => x - y);
  const pos = (s.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (s[base + 1] !== undefined) {
    return s[base] + rest * (s[base + 1] - s[base]);
  }
  return s[base];
};

export const iqr = (a) => {
  if (!a.length) return NaN;
  return kuartil(a, 0.75) - kuartil(a, 0.25);
};

export const skewness = (a) => {
  const n = a.length;
  if (n < 3) return NaN;
  const m = rata(a);
  const s = sd(a);
  if (s === 0 || Number.isNaN(s)) return NaN;
  let sum3 = 0;
  for (const v of a) {
    sum3 += Math.pow((v - m) / s, 3);
  }
  return (n / ((n - 1) * (n - 2))) * sum3;
};

export const kurtosis = (a) => {
  const n = a.length;
  if (n < 4) return NaN;
  const m = rata(a);
  const s = sd(a);
  if (s === 0 || Number.isNaN(s)) return NaN;
  let sum4 = 0;
  for (const v of a) {
    sum4 += Math.pow((v - m) / s, 4);
  }
  const term1 = ((n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3))) * sum4;
  const term2 = (3 * (n - 1) * (n - 1)) / ((n - 2) * (n - 3));
  return term1 - term2;
};

export function hitungDeskriptif(a) {
  const n = a.length;
  return {
    n,
    jumlah: n ? jumlah(a) : NaN,
    rata: rata(a),
    median: median(a),
    modus: modus(a),
    varian: varian(a),
    sd: sd(a),
    se: se(a),
    min: minVal(a),
    max: maxVal(a),
    range: range(a),
    q1: kuartil(a, 0.25),
    q3: kuartil(a, 0.75),
    iqr: iqr(a),
    skewness: skewness(a),
    kurtosis: kurtosis(a),
  };
}

export function tabelFrekuensi(values, type = 'numerik') {
  const n = values.length;
  if (!n) return [];

  if (type === 'kategorik') {
    const counts = new Map();
    for (const v of values) {
      const key = String(v).trim();
      if (key === '') continue;
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    const entries = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    const total = entries.reduce((acc, [, c]) => acc + c, 0);
    let cum = 0;
    return entries.map(([label, freq]) => {
      cum += freq;
      return {
        label,
        frekuensi: freq,
        persen: (freq / total) * 100,
        kumulatif: (cum / total) * 100,
      };
    });
  }

  const nums = values.filter((v) => typeof v === 'number' && !Number.isNaN(v));
  if (!nums.length) return [];

  const uniqueVals = [...new Set(nums)].sort((a, b) => a - b);
  if (uniqueVals.length <= 8) {
    let cum = 0;
    return uniqueVals.map((val) => {
      const freq = nums.filter((x) => x === val).length;
      cum += freq;
      return {
        label: String(val),
        frekuensi: freq,
        persen: (freq / nums.length) * 100,
        kumulatif: (cum / nums.length) * 100,
      };
    });
  }

  const min = Math.min(...nums);
  const max = Math.max(...nums);
  const k = Math.max(3, Math.ceil(1 + 3.322 * Math.log10(nums.length)));
  const width = (max - min) / k || 1;
  const rows = [];
  let cum = 0;

  for (let i = 0; i < k; i++) {
    const low = min + i * width;
    const high = i === k - 1 ? max : min + (i + 1) * width;
    const freq = nums.filter((x) =>
      i === k - 1 ? x >= low && x <= high : x >= low && x < high
    ).length;
    cum += freq;
    rows.push({
      label: `${low.toFixed(2)} – ${high.toFixed(2)}`,
      batasBawah: low,
      batasAtas: high,
      titikTengah: (low + high) / 2,
      frekuensi: freq,
      persen: (freq / nums.length) * 100,
      kumulatif: (cum / nums.length) * 100,
    });
  }

  return rows;
}
