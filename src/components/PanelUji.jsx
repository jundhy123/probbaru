import React, { useMemo, useState } from 'react';
import { useData } from '../context/DataContext';
import {
  extractGroupedNumeric,
  extractNumericColumn,
  extractPairedCategorical,
  extractPairedNumeric,
} from '../utils/dataHelpers';
import { fmt, fmtP } from '../utils/format';
import { ujiAnova } from '../utils/stat/ujiAnova';
import { ujiChiSquare } from '../utils/stat/ujiChiSquare';
import { ujiKorelasi } from '../utils/stat/ujiKorelasi';
import { ujiNormalitas } from '../utils/stat/ujiNormalitas';
import { ujiRegresi } from '../utils/stat/ujiRegresi';
import { ujiTBerpasangan } from '../utils/stat/ujiTBerpasangan';
import { ujiTIndependen } from '../utils/stat/ujiTIndependen';
import { ujiTSatu } from '../utils/stat/ujiTSatu';

const TEST_LIST = [
  { id: 't-satu', title: 'One-Sample t-Test', sub: 'Bandingkan mean dengan μ₀' },
  { id: 't-independen', title: 'Independent t-Test', sub: '2 kelompok (Metode Welch)' },
  { id: 't-berpasangan', title: 'Paired t-Test', sub: '2 pengukuran berpasangan' },
  { id: 'anova', title: 'One-Way ANOVA', sub: 'Bandingkan ≥ 2 kelompok' },
  { id: 'normalitas', title: 'Shapiro-Wilk', sub: 'Uji normalitas (Royston)' },
  { id: 'korelasi', title: 'Korelasi Pearson', sub: 'Hubungan linear dua variabel' },
  { id: 'chi-square', title: 'Chi-Square', sub: 'Independensi dua kategori' },
  { id: 'regresi', title: 'Regresi Linear', sub: 'Model prediksi y = b₀ + b₁x' },
];

export default function PanelUji() {
  const { columns, types, rows } = useData();

  const numCols = useMemo(
    () => columns.map((name, idx) => ({ name, idx })).filter((c) => types[c.idx] === 'numerik'),
    [columns, types]
  );
  const catCols = useMemo(
    () => columns.map((name, idx) => ({ name, idx })).filter((c) => types[c.idx] === 'kategorik'),
    [columns, types]
  );

  const firstNum = numCols[0]?.idx ?? 0;
  const secondNum = numCols[1]?.idx ?? firstNum;
  const firstCat = catCols[0]?.idx ?? 0;
  const secondCat = catCols[1]?.idx ?? firstCat;

  const [testId, setTestId] = useState('t-satu');
  const [alpha, setAlpha] = useState(0.05);
  const [arah, setArah] = useState('two');

  // Parameter per uji
  const [varA, setVarA] = useState(firstNum);
  const [varB, setVarB] = useState(secondNum);
  const [groupCol, setGroupCol] = useState(firstCat);
  const [catColA, setCatColA] = useState(firstCat);
  const [catColB, setCatColB] = useState(secondCat);
  const [mu0, setMu0] = useState('75');
  const [indepMode, setIndepMode] = useState('group'); // 'group' | 'columns'
  const [groupVal1, setGroupVal1] = useState('');
  const [groupVal2, setGroupVal2] = useState('');
  const [anovaMode, setAnovaMode] = useState('group'); // 'group' | 'columns'
  const [anovaCols, setAnovaCols] = useState(() => numCols.map((c) => c.idx));

  const safeIdx = (idx, fallback = 0) => (idx >= 0 && idx < columns.length ? idx : fallback);
  const idxA = safeIdx(varA, firstNum);
  const idxB = safeIdx(varB, secondNum);
  const idxGrp = safeIdx(groupCol, firstCat);
  const idxCatA = safeIdx(catColA, firstCat);
  const idxCatB = safeIdx(catColB, secondCat);

  const uniqueGroups = useMemo(() => {
    const set = new Set();
    for (const r of rows) {
      const v = r[idxGrp] == null ? '' : String(r[idxGrp]).trim();
      if (v !== '') set.add(v);
    }
    return [...set];
  }, [rows, idxGrp]);

  const g1Name = uniqueGroups.includes(groupVal1) ? groupVal1 : uniqueGroups[0] || '';
  const g2Name =
    uniqueGroups.includes(groupVal2) && groupVal2 !== g1Name
      ? groupVal2
      : uniqueGroups.find((g) => g !== g1Name) || '';

  const analysis = useMemo(() => {
    try {
      if (testId === 't-satu') {
        const data = extractNumericColumn(rows, idxA);
        const parsedMu = Number(mu0);
        if (Number.isNaN(parsedMu)) throw new Error('Nilai μ₀ harus berupa angka valid.');
        const res = ujiTSatu(data, parsedMu, alpha, arah);
        return {
          ok: true,
          res,
          h0: `μ = ${parsedMu}`,
          h1:
            arah === 'greater'
              ? `μ > ${parsedMu}`
              : arah === 'less'
                ? `μ < ${parsedMu}`
                : `μ ≠ ${parsedMu}`,
          kesimpulan: res.tolakH0
            ? `Tolak H₀ (p = ${fmtP(res.pValue)} < α = ${alpha}). Terdapat bukti statistik yang signifikan bahwa rata-rata ${columns[idxA]} berbeda dari ${parsedMu}.`
            : `Gagal Tolak H₀ (p = ${fmtP(res.pValue)} ≥ α = ${alpha}). Belum ada cukup bukti bahwa rata-rata ${columns[idxA]} berbeda dari ${parsedMu}.`,
        };
      }

      if (testId === 't-independen') {
        let g1;
        let g2;
        let label1;
        let label2;
        if (indepMode === 'group') {
          if (!g1Name || !g2Name || g1Name === g2Name) {
            throw new Error('Pilih dua kategori kelompok yang berbeda.');
          }
          const grouped = extractGroupedNumeric(rows, idxA, idxGrp);
          g1 = grouped.find((g) => g.name === g1Name)?.values || [];
          g2 = grouped.find((g) => g.name === g2Name)?.values || [];
          label1 = g1Name;
          label2 = g2Name;
        } else {
          g1 = extractNumericColumn(rows, idxA);
          g2 = extractNumericColumn(rows, idxB);
          label1 = columns[idxA];
          label2 = columns[idxB];
        }
        const res = ujiTIndependen(g1, g2, alpha, arah);
        return {
          ok: true,
          res: { ...res, label1, label2 },
          h0: `μ₁ (${label1}) = μ₂ (${label2})`,
          h1:
            arah === 'greater'
              ? `μ₁ > μ₂`
              : arah === 'less'
                ? `μ₁ < μ₂`
                : `μ₁ ≠ μ₂`,
          kesimpulan: res.tolakH0
            ? `Tolak H₀ (p = ${fmtP(res.pValue)} < α = ${alpha}). Rata-rata ${label1} dan ${label2} berbeda secara signifikan.`
            : `Gagal Tolak H₀ (p = ${fmtP(res.pValue)} ≥ α = ${alpha}). Tidak terdapat perbedaan rata-rata yang signifikan antara ${label1} dan ${label2}.`,
        };
      }

      if (testId === 't-berpasangan') {
        const { x, y } = extractPairedNumeric(rows, idxA, idxB);
        const res = ujiTBerpasangan(x, y, alpha, arah);
        return {
          ok: true,
          res: { ...res, label1: columns[idxA], label2: columns[idxB] },
          h0: `μ_d (${columns[idxA]} − ${columns[idxB]}) = 0`,
          h1: arah === 'greater' ? 'μ_d > 0' : arah === 'less' ? 'μ_d < 0' : 'μ_d ≠ 0',
          kesimpulan: res.tolakH0
            ? `Tolak H₀ (p = ${fmtP(res.pValue)} < α = ${alpha}). Terdapat perbedaan yang signifikan antara ${columns[idxA]} dan ${columns[idxB]}.`
            : `Gagal Tolak H₀ (p = ${fmtP(res.pValue)} ≥ α = ${alpha}). Tidak ada perbedaan signifikan antara pasangan ${columns[idxA]} dan ${columns[idxB]}.`,
        };
      }

      if (testId === 'anova') {
        let groups;
        if (anovaMode === 'group') {
          groups = extractGroupedNumeric(rows, idxA, idxGrp);
        } else {
          const validCols = anovaCols.filter((i) => i < columns.length && types[i] === 'numerik');
          groups = validCols.map((i) => ({
            name: columns[i],
            values: extractNumericColumn(rows, i),
          }));
        }
        const res = ujiAnova(groups, alpha);
        return {
          ok: true,
          res,
          h0: 'μ₁ = μ₂ = ... = μₖ (Semua rata-rata kelompok sama)',
          h1: 'Minimal terdapat satu kelompok dengan rata-rata berbeda',
          kesimpulan: res.tolakH0
            ? `Tolak H₀ (F = ${fmt(res.fStat, 3)}, p = ${fmtP(res.pValue)} < α = ${alpha}). Terdapat perbedaan rata-rata yang signifikan antar kelompok.`
            : `Gagal Tolak H₀ (F = ${fmt(res.fStat, 3)}, p = ${fmtP(res.pValue)} ≥ α = ${alpha}). Tidak terdapat perbedaan rata-rata yang signifikan antar kelompok.`,
        };
      }

      if (testId === 'normalitas') {
        const data = extractNumericColumn(rows, idxA);
        const res = ujiNormalitas(data, alpha);
        return {
          ok: true,
          res,
          h0: `Data ${columns[idxA]} berdistribusi Normal`,
          h1: `Data ${columns[idxA]} tidak berdistribusi Normal`,
          kesimpulan: res.tolakH0
            ? `Tolak H₀ (W = ${fmt(res.W, 4)}, p = ${fmtP(res.pValue)} < α = ${alpha}). Data ${columns[idxA]} menyimpang signifikan dari distribusi Normal.`
            : `Gagal Tolak H₀ (W = ${fmt(res.W, 4)}, p = ${fmtP(res.pValue)} ≥ α = ${alpha}). Data ${columns[idxA]} memenuhi asumsi distribusi Normal.`,
        };
      }

      if (testId === 'korelasi') {
        const { x, y } = extractPairedNumeric(rows, idxA, idxB);
        const res = ujiKorelasi(x, y, alpha, arah);
        return {
          ok: true,
          res,
          h0: `ρ (${columns[idxA]}, ${columns[idxB]}) = 0`,
          h1: arah === 'greater' ? 'ρ > 0' : arah === 'less' ? 'ρ < 0' : 'ρ ≠ 0',
          kesimpulan: res.tolakH0
            ? `Tolak H₀ (r = ${fmt(res.r, 4)}, p = ${fmtP(res.pValue)} < α = ${alpha}). Terdapat korelasi linear signifikan (${res.kekuatan}) antara ${columns[idxA]} dan ${columns[idxB]}.`
            : `Gagal Tolak H₀ (r = ${fmt(res.r, 4)}, p = ${fmtP(res.pValue)} ≥ α = ${alpha}). Tidak terdapat korelasi linear yang signifikan.`,
        };
      }

      if (testId === 'chi-square') {
        const { a, b } = extractPairedCategorical(rows, idxCatA, idxCatB);
        const res = ujiChiSquare(a, b, alpha);
        return {
          ok: true,
          res,
          h0: `${columns[idxCatA]} dan ${columns[idxCatB]} saling independen (tidak berhubungan)`,
          h1: `${columns[idxCatA]} dan ${columns[idxCatB]} saling bergantung (ada hubungan)`,
          kesimpulan: res.tolakH0
            ? `Tolak H₀ (χ² = ${fmt(res.chi2, 4)}, p = ${fmtP(res.pValue)} < α = ${alpha}). Terdapat hubungan signifikan antara ${columns[idxCatA]} dan ${columns[idxCatB]}.`
            : `Gagal Tolak H₀ (χ² = ${fmt(res.chi2, 4)}, p = ${fmtP(res.pValue)} ≥ α = ${alpha}). Tidak terdapat hubungan signifikan antara kedua variabel kategorik.`,
        };
      }

      if (testId === 'regresi') {
        const { x, y } = extractPairedNumeric(rows, idxA, idxB);
        const res = ujiRegresi(x, y, alpha);
        return {
          ok: true,
          res: { ...res, xName: columns[idxA], yName: columns[idxB] },
          h0: `β₁ = 0 (${columns[idxA]} tidak berpengaruh linear terhadap ${columns[idxB]})`,
          h1: `β₁ ≠ 0 (${columns[idxA]} berpengaruh linear terhadap ${columns[idxB]})`,
          kesimpulan: res.tolakH0
            ? `Tolak H₀ (F = ${fmt(res.fStat, 3)}, p = ${fmtP(res.pValue)} < α = ${alpha}). Model regresi signifikan dan menjelaskan ${fmt(res.rSquared * 100, 2)}% variasi ${columns[idxB]}.`
            : `Gagal Tolak H₀ (F = ${fmt(res.fStat, 3)}, p = ${fmtP(res.pValue)} ≥ α = ${alpha}). Pengaruh ${columns[idxA]} terhadap ${columns[idxB]} tidak signifikan.`,
        };
      }

      return { ok: false, error: 'Metode uji tidak dikenal.' };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }, [
    testId,
    rows,
    columns,
    types,
    idxA,
    idxB,
    idxGrp,
    idxCatA,
    idxCatB,
    mu0,
    alpha,
    arah,
    indepMode,
    g1Name,
    g2Name,
    anovaMode,
    anovaCols,
  ]);

  const toggleAnovaCol = (idx) => {
    setAnovaCols((prev) =>
      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
    );
  };

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Uji Hipotesis Statistik</h2>
          <p className="panel-subtitle">
            Pilih metode uji parametrik/non-parametrik, atur variabel &amp; taraf signifikansi (α).
          </p>
        </div>
      </div>

      {/* Selector Uji */}
      <div className="card">
        <h3 className="card-title">Pilih Metode Uji</h3>
        <div className="test-grid">
          {TEST_LIST.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`test-card-btn ${testId === t.id ? 'active' : ''}`}
              onClick={() => setTestId(t.id)}
            >
              <div className="test-card-title">{t.title}</div>
              <div className="test-card-sub">{t.sub}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Konfigurasi Variabel */}
      <div className="card">
        <h3 className="card-title">Konfigurasi Variabel &amp; Parameter</h3>

        <div className="form-grid">
          {['t-satu', 'normalitas'].includes(testId) && (
            <div className="form-group">
              <label className="form-label">Variabel Numerik</label>
              <select
                className="form-control"
                value={idxA}
                onChange={(e) => setVarA(Number(e.target.value))}
              >
                {numCols.map((c) => (
                  <option key={c.idx} value={c.idx}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {testId === 't-satu' && (
            <div className="form-group">
              <label className="form-label">Nilai Uji Hipotesis (μ₀)</label>
              <input
                type="number"
                step="any"
                className="form-control"
                value={mu0}
                onChange={(e) => setMu0(e.target.value)}
              />
            </div>
          )}

          {testId === 't-independen' && (
            <>
              <div className="form-group">
                <label className="form-label">Mode Input Kelompok</label>
                <select
                  className="form-control"
                  value={indepMode}
                  onChange={(e) => setIndepMode(e.target.value)}
                >
                  <option value="group">1 Variabel Nilai + 1 Variabel Grup</option>
                  <option value="columns">2 Kolom Numerik Terpisah</option>
                </select>
              </div>
              {indepMode === 'group' ? (
                <>
                  <div className="form-group">
                    <label className="form-label">Variabel Nilai (Numerik)</label>
                    <select
                      className="form-control"
                      value={idxA}
                      onChange={(e) => setVarA(Number(e.target.value))}
                    >
                      {numCols.map((c) => (
                        <option key={c.idx} value={c.idx}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Variabel Grup</label>
                    <select
                      className="form-control"
                      value={idxGrp}
                      onChange={(e) => setGroupCol(Number(e.target.value))}
                    >
                      {columns.map((name, idx) => (
                        <option key={idx} value={idx}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Kelompok 1</label>
                    <select
                      className="form-control"
                      value={g1Name}
                      onChange={(e) => setGroupVal1(e.target.value)}
                    >
                      {uniqueGroups.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Kelompok 2</label>
                    <select
                      className="form-control"
                      value={g2Name}
                      onChange={(e) => setGroupVal2(e.target.value)}
                    >
                      {uniqueGroups.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <div className="form-group">
                    <label className="form-label">Variabel Kelompok 1</label>
                    <select
                      className="form-control"
                      value={idxA}
                      onChange={(e) => setVarA(Number(e.target.value))}
                    >
                      {numCols.map((c) => (
                        <option key={c.idx} value={c.idx}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Variabel Kelompok 2</label>
                    <select
                      className="form-control"
                      value={idxB}
                      onChange={(e) => setVarB(Number(e.target.value))}
                    >
                      {numCols.map((c) => (
                        <option key={c.idx} value={c.idx}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}
            </>
          )}

          {['t-berpasangan', 'korelasi', 'regresi'].includes(testId) && (
            <>
              <div className="form-group">
                <label className="form-label">
                  {testId === 'regresi'
                    ? 'Variabel Independen (X)'
                    : testId === 't-berpasangan'
                      ? 'Variabel 1 (Pre / Sebelum)'
                      : 'Variabel X'}
                </label>
                <select
                  className="form-control"
                  value={idxA}
                  onChange={(e) => setVarA(Number(e.target.value))}
                >
                  {numCols.map((c) => (
                    <option key={c.idx} value={c.idx}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">
                  {testId === 'regresi'
                    ? 'Variabel Dependen (Y)'
                    : testId === 't-berpasangan'
                      ? 'Variabel 2 (Post / Sesudah)'
                      : 'Variabel Y'}
                </label>
                <select
                  className="form-control"
                  value={idxB}
                  onChange={(e) => setVarB(Number(e.target.value))}
                >
                  {numCols.map((c) => (
                    <option key={c.idx} value={c.idx}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {testId === 'anova' && (
            <>
              <div className="form-group">
                <label className="form-label">Mode Input ANOVA</label>
                <select
                  className="form-control"
                  value={anovaMode}
                  onChange={(e) => setAnovaMode(e.target.value)}
                >
                  <option value="group">1 Variabel Nilai + 1 Faktor Grup</option>
                  <option value="columns">Pilih Beberapa Kolom Numerik</option>
                </select>
              </div>
              {anovaMode === 'group' ? (
                <>
                  <div className="form-group">
                    <label className="form-label">Variabel Nilai (Numerik)</label>
                    <select
                      className="form-control"
                      value={idxA}
                      onChange={(e) => setVarA(Number(e.target.value))}
                    >
                      {numCols.map((c) => (
                        <option key={c.idx} value={c.idx}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Variabel Faktor (Grup)</label>
                    <select
                      className="form-control"
                      value={idxGrp}
                      onChange={(e) => setGroupCol(Number(e.target.value))}
                    >
                      {columns.map((name, idx) => (
                        <option key={idx} value={idx}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              ) : (
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Pilih Variabel Kelompok (≥ 2 kolom)</label>
                  <div className="chip-list">
                    {numCols.map((c) => (
                      <button
                        key={c.idx}
                        type="button"
                        className={`chip-btn ${anovaCols.includes(c.idx) ? 'selected' : ''}`}
                        onClick={() => toggleAnovaCol(c.idx)}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {testId === 'chi-square' && (
            <>
              <div className="form-group">
                <label className="form-label">Variabel Baris</label>
                <select
                  className="form-control"
                  value={idxCatA}
                  onChange={(e) => setCatColA(Number(e.target.value))}
                >
                  {columns.map((name, idx) => (
                    <option key={idx} value={idx}>
                      {name} ({types[idx]})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Variabel Kolom</label>
                <select
                  className="form-control"
                  value={idxCatB}
                  onChange={(e) => setCatColB(Number(e.target.value))}
                >
                  {columns.map((name, idx) => (
                    <option key={idx} value={idx}>
                      {name} ({types[idx]})
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {['t-satu', 't-independen', 't-berpasangan', 'korelasi'].includes(testId) && (
            <div className="form-group">
              <label className="form-label">Arah Hipotesis (H₁)</label>
              <select
                className="form-control"
                value={arah}
                onChange={(e) => setArah(e.target.value)}
              >
                <option value="two">Dua Arah (≠)</option>
                <option value="greater">Satu Arah Kanan (&gt;)</option>
                <option value="less">Satu Arah Kiri (&lt;)</option>
              </select>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Taraf Signifikansi (α)</label>
            <select
              className="form-control"
              value={alpha}
              onChange={(e) => setAlpha(Number(e.target.value))}
            >
              <option value={0.01}>0,01 (99% CI)</option>
              <option value={0.05}>0,05 (95% CI)</option>
              <option value={0.1}>0,10 (90% CI)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Hasil Uji */}
      <div className="card">
        <h3 className="card-title">Hasil Analisis Statistik</h3>
        {!analysis.ok ? (
          <div className="alert-error">{analysis.error}</div>
        ) : (
          <>
            <div style={{ marginBottom: 14, fontSize: 13, color: 'var(--text-muted)' }}>
              <div>
                <strong>H₀:</strong> {analysis.h0}
              </div>
              <div>
                <strong>H₁:</strong> {analysis.h1}
              </div>
            </div>

            {/* Render KPI & Tabel Detail per Uji */}
            {testId === 't-satu' && (
              <>
                <div className="kpi-grid">
                  <div className="kpi-box">
                    <div className="kpi-label">Statistik t</div>
                    <div className="kpi-value">{fmt(analysis.res.t, 4)}</div>
                  </div>
                  <div className="kpi-box">
                    <div className="kpi-label">Derajat Bebas (df)</div>
                    <div className="kpi-value">{analysis.res.df}</div>
                  </div>
                  <div className="kpi-box">
                    <div className="kpi-label">p-value</div>
                    <div className="kpi-value">{fmtP(analysis.res.pValue)}</div>
                  </div>
                  <div className="kpi-box">
                    <div className="kpi-label">Cohen&apos;s d</div>
                    <div className="kpi-value">{fmt(analysis.res.cohensD, 3)}</div>
                  </div>
                </div>
                <div className="table-wrap">
                  <table className="stat-table">
                    <thead>
                      <tr>
                        <th className="num">N</th>
                        <th className="num">Mean</th>
                        <th className="num">Std. Dev</th>
                        <th className="num">SE Mean</th>
                        <th className="num">Selisih (Mean − μ₀)</th>
                        <th className="num">CI {(1 - alpha) * 100}% Bawah</th>
                        <th className="num">CI {(1 - alpha) * 100}% Atas</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="num">{analysis.res.n}</td>
                        <td className="num">{fmt(analysis.res.mean, 4)}</td>
                        <td className="num">{fmt(analysis.res.sd, 4)}</td>
                        <td className="num">{fmt(analysis.res.se, 4)}</td>
                        <td className="num">{fmt(analysis.res.meanDiff, 4)}</td>
                        <td className="num">{fmt(analysis.res.ciLow, 4)}</td>
                        <td className="num">{fmt(analysis.res.ciHigh, 4)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {testId === 't-independen' && (
              <>
                <div className="kpi-grid">
                  <div className="kpi-box">
                    <div className="kpi-label">Welch t</div>
                    <div className="kpi-value">{fmt(analysis.res.t, 4)}</div>
                  </div>
                  <div className="kpi-box">
                    <div className="kpi-label">df (Welch)</div>
                    <div className="kpi-value">{fmt(analysis.res.df, 2)}</div>
                  </div>
                  <div className="kpi-box">
                    <div className="kpi-label">p-value</div>
                    <div className="kpi-value">{fmtP(analysis.res.pValue)}</div>
                  </div>
                  <div className="kpi-box">
                    <div className="kpi-label">Cohen&apos;s d</div>
                    <div className="kpi-value">{fmt(analysis.res.cohensD, 3)}</div>
                  </div>
                </div>
                <div className="table-wrap">
                  <table className="stat-table">
                    <thead>
                      <tr>
                        <th>Kelompok</th>
                        <th className="num">N</th>
                        <th className="num">Mean</th>
                        <th className="num">Std. Dev</th>
                        <th className="num">Varian</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td style={{ fontWeight: 700 }}>{analysis.res.label1}</td>
                        <td className="num">{analysis.res.n1}</td>
                        <td className="num">{fmt(analysis.res.mean1, 4)}</td>
                        <td className="num">{fmt(analysis.res.sd1, 4)}</td>
                        <td className="num">{fmt(analysis.res.var1, 4)}</td>
                      </tr>
                      <tr>
                        <td style={{ fontWeight: 700 }}>{analysis.res.label2}</td>
                        <td className="num">{analysis.res.n2}</td>
                        <td className="num">{fmt(analysis.res.mean2, 4)}</td>
                        <td className="num">{fmt(analysis.res.sd2, 4)}</td>
                        <td className="num">{fmt(analysis.res.var2, 4)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p style={{ marginTop: 10, fontSize: 12.5, color: 'var(--text-muted)' }}>
                  Selisih Mean = {fmt(analysis.res.meanDiff, 4)} (SE ={' '}
                  {fmt(analysis.res.seDiff, 4)}), CI {(1 - alpha) * 100}%: [
                  {fmt(analysis.res.ciLow, 4)}, {fmt(analysis.res.ciHigh, 4)}]
                </p>
              </>
            )}

            {testId === 't-berpasangan' && (
              <>
                <div className="kpi-grid">
                  <div className="kpi-box">
                    <div className="kpi-label">Statistik t</div>
                    <div className="kpi-value">{fmt(analysis.res.t, 4)}</div>
                  </div>
                  <div className="kpi-box">
                    <div className="kpi-label">df (n − 1)</div>
                    <div className="kpi-value">{analysis.res.df}</div>
                  </div>
                  <div className="kpi-box">
                    <div className="kpi-label">p-value</div>
                    <div className="kpi-value">{fmtP(analysis.res.pValue)}</div>
                  </div>
                  <div className="kpi-box">
                    <div className="kpi-label">Mean Selisih</div>
                    <div className="kpi-value">{fmt(analysis.res.meanDiff, 3)}</div>
                  </div>
                </div>
                <div className="table-wrap">
                  <table className="stat-table">
                    <thead>
                      <tr>
                        <th>Pasangan</th>
                        <th className="num">N</th>
                        <th className="num">Mean</th>
                        <th className="num">Std. Dev</th>
                        <th className="num">SE Selisih</th>
                        <th className="num">CI {(1 - alpha) * 100}%</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td style={{ fontWeight: 700 }}>{analysis.res.label1}</td>
                        <td className="num">{analysis.res.n}</td>
                        <td className="num">{fmt(analysis.res.mean1, 4)}</td>
                        <td className="num">{fmt(analysis.res.sd1, 4)}</td>
                        <td className="num">-</td>
                        <td className="num">-</td>
                      </tr>
                      <tr>
                        <td style={{ fontWeight: 700 }}>{analysis.res.label2}</td>
                        <td className="num">{analysis.res.n}</td>
                        <td className="num">{fmt(analysis.res.mean2, 4)}</td>
                        <td className="num">{fmt(analysis.res.sd2, 4)}</td>
                        <td className="num">-</td>
                        <td className="num">-</td>
                      </tr>
                      <tr>
                        <td style={{ fontWeight: 700 }}>Selisih (1 − 2)</td>
                        <td className="num">{analysis.res.n}</td>
                        <td className="num">{fmt(analysis.res.meanDiff, 4)}</td>
                        <td className="num">{fmt(analysis.res.sdDiff, 4)}</td>
                        <td className="num">{fmt(analysis.res.seDiff, 4)}</td>
                        <td className="num">
                          [{fmt(analysis.res.ciLow, 3)}, {fmt(analysis.res.ciHigh, 3)}]
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {testId === 'anova' && (
              <>
                <div className="kpi-grid">
                  <div className="kpi-box">
                    <div className="kpi-label">F-Hitung</div>
                    <div className="kpi-value">{fmt(analysis.res.fStat, 4)}</div>
                  </div>
                  <div className="kpi-box">
                    <div className="kpi-label">df (Between, Within)</div>
                    <div className="kpi-value">
                      {analysis.res.dfB}, {analysis.res.dfW}
                    </div>
                  </div>
                  <div className="kpi-box">
                    <div className="kpi-label">p-value</div>
                    <div className="kpi-value">{fmtP(analysis.res.pValue)}</div>
                  </div>
                  <div className="kpi-box">
                    <div className="kpi-label">Eta-Squared (η²)</div>
                    <div className="kpi-value">{fmt(analysis.res.etaSquared, 4)}</div>
                  </div>
                </div>

                <div className="table-wrap" style={{ marginBottom: 14 }}>
                  <table className="stat-table">
                    <thead>
                      <tr>
                        <th>Sumber Variasi</th>
                        <th className="num">Sum of Squares (SS)</th>
                        <th className="num">df</th>
                        <th className="num">Mean Square (MS)</th>
                        <th className="num">F</th>
                        <th className="num">p-value</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td style={{ fontWeight: 700 }}>Antar Kelompok (Between)</td>
                        <td className="num">{fmt(analysis.res.ssb, 4)}</td>
                        <td className="num">{analysis.res.dfB}</td>
                        <td className="num">{fmt(analysis.res.msb, 4)}</td>
                        <td className="num">{fmt(analysis.res.fStat, 4)}</td>
                        <td className="num">{fmtP(analysis.res.pValue)}</td>
                      </tr>
                      <tr>
                        <td style={{ fontWeight: 700 }}>Dalam Kelompok (Within)</td>
                        <td className="num">{fmt(analysis.res.ssw, 4)}</td>
                        <td className="num">{analysis.res.dfW}</td>
                        <td className="num">{fmt(analysis.res.msw, 4)}</td>
                        <td className="num">-</td>
                        <td className="num">-</td>
                      </tr>
                      <tr>
                        <td style={{ fontWeight: 700 }}>Total</td>
                        <td className="num">{fmt(analysis.res.sst, 4)}</td>
                        <td className="num">{analysis.res.dfT}</td>
                        <td className="num">-</td>
                        <td className="num">-</td>
                        <td className="num">-</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="table-wrap">
                  <table className="stat-table">
                    <thead>
                      <tr>
                        <th>Kelompok</th>
                        <th className="num">N</th>
                        <th className="num">Mean</th>
                        <th className="num">Std. Dev</th>
                        <th className="num">Min</th>
                        <th className="num">Max</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analysis.res.groupStats.map((g) => (
                        <tr key={g.name}>
                          <td style={{ fontWeight: 700 }}>{g.name}</td>
                          <td className="num">{g.n}</td>
                          <td className="num">{fmt(g.mean, 4)}</td>
                          <td className="num">{fmt(g.sd, 4)}</td>
                          <td className="num">{fmt(g.min, 3)}</td>
                          <td className="num">{fmt(g.max, 3)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {testId === 'normalitas' && (
              <div className="kpi-grid">
                <div className="kpi-box">
                  <div className="kpi-label">Jumlah Sampel (N)</div>
                  <div className="kpi-value">{analysis.res.n}</div>
                </div>
                <div className="kpi-box">
                  <div className="kpi-label">Statistik Shapiro-Wilk (W)</div>
                  <div className="kpi-value">{fmt(analysis.res.W, 5)}</div>
                </div>
                <div className="kpi-box">
                  <div className="kpi-label">p-value</div>
                  <div className="kpi-value">{fmtP(analysis.res.pValue)}</div>
                </div>
                <div className="kpi-box">
                  <div className="kpi-label">Status Distribusi</div>
                  <div className="kpi-value" style={{ fontSize: 16 }}>
                    {analysis.res.normal ? 'Normal' : 'Tidak Normal'}
                  </div>
                </div>
              </div>
            )}

            {testId === 'korelasi' && (
              <>
                <div className="kpi-grid">
                  <div className="kpi-box">
                    <div className="kpi-label">Koefisien Pearson (r)</div>
                    <div className="kpi-value">{fmt(analysis.res.r, 4)}</div>
                  </div>
                  <div className="kpi-box">
                    <div className="kpi-label">Determinasi (R²)</div>
                    <div className="kpi-value">{fmt(analysis.res.rSquared, 4)}</div>
                  </div>
                  <div className="kpi-box">
                    <div className="kpi-label">Statistik t (df={analysis.res.df})</div>
                    <div className="kpi-value">{fmt(analysis.res.t, 4)}</div>
                  </div>
                  <div className="kpi-box">
                    <div className="kpi-label">p-value</div>
                    <div className="kpi-value">{fmtP(analysis.res.pValue)}</div>
                  </div>
                </div>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
                  N = {analysis.res.n} pasangan | Kekuatan hubungan:{' '}
                  <strong>{analysis.res.kekuatan}</strong> | Kovarians ={' '}
                  {fmt(analysis.res.cov, 4)} | CI {(1 - alpha) * 100}% Fisher-Z: [
                  {fmt(analysis.res.ciLow, 4)}, {fmt(analysis.res.ciHigh, 4)}]
                </p>
              </>
            )}

            {testId === 'chi-square' && (
              <>
                <div className="kpi-grid">
                  <div className="kpi-box">
                    <div className="kpi-label">Chi-Square (χ²)</div>
                    <div className="kpi-value">{fmt(analysis.res.chi2, 4)}</div>
                  </div>
                  <div className="kpi-box">
                    <div className="kpi-label">Derajat Bebas (df)</div>
                    <div className="kpi-value">{analysis.res.df}</div>
                  </div>
                  <div className="kpi-box">
                    <div className="kpi-label">p-value</div>
                    <div className="kpi-value">{fmtP(analysis.res.pValue)}</div>
                  </div>
                  <div className="kpi-box">
                    <div className="kpi-label">Cramér&apos;s V</div>
                    <div className="kpi-value">{fmt(analysis.res.cramersV, 4)}</div>
                  </div>
                </div>

                <div className="table-wrap">
                  <table className="stat-table">
                    <thead>
                      <tr>
                        <th>
                          {columns[idxCatA]} \ {columns[idxCatB]}
                        </th>
                        {analysis.res.colLabels.map((c) => (
                          <th key={c} className="num">
                            {c}
                          </th>
                        ))}
                        <th className="num">Total Baris</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analysis.res.rowLabels.map((rLabel, i) => (
                        <tr key={rLabel}>
                          <td style={{ fontWeight: 700 }}>{rLabel}</td>
                          {analysis.res.colLabels.map((cLabel, j) => (
                            <td key={cLabel} className="num">
                              <strong>{analysis.res.observed[i][j]}</strong>{' '}
                              <span style={{ fontSize: 11.5, color: 'var(--text-light)' }}>
                                (E: {fmt(analysis.res.expected[i][j], 2)})
                              </span>
                            </td>
                          ))}
                          <td className="num" style={{ fontWeight: 700 }}>
                            {analysis.res.rowTotals[i]}
                          </td>
                        </tr>
                      ))}
                      <tr>
                        <td style={{ fontWeight: 700 }}>Total Kolom</td>
                        {analysis.res.colTotals.map((ct, j) => (
                          <td key={j} className="num" style={{ fontWeight: 700 }}>
                            {ct}
                          </td>
                        ))}
                        <td className="num" style={{ fontWeight: 700 }}>
                          {analysis.res.total}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {analysis.res.expectedBelow5 > 0 && (
                  <div className="alert-warn">
                    Catatan asumsi: Terdapat {analysis.res.expectedBelow5} dari{' '}
                    {analysis.res.totalCells} sel dengan frekuensi harapan (E) &lt; 5.
                  </div>
                )}
              </>
            )}

            {testId === 'regresi' && (
              <>
                <div className="equation-box">
                  Persamaan Regresi: ŷ ({analysis.res.yName}) = {fmt(analysis.res.intercept, 4)}{' '}
                  {analysis.res.slope >= 0 ? '+' : '−'} {fmt(Math.abs(analysis.res.slope), 4)} ·{' '}
                  {analysis.res.xName}
                </div>
                <div className="kpi-grid">
                  <div className="kpi-box">
                    <div className="kpi-label">R² (Koef. Determinasi)</div>
                    <div className="kpi-value">{fmt(analysis.res.rSquared, 4)}</div>
                  </div>
                  <div className="kpi-box">
                    <div className="kpi-label">Adjusted R²</div>
                    <div className="kpi-value">{fmt(analysis.res.adjRSquared, 4)}</div>
                  </div>
                  <div className="kpi-box">
                    <div className="kpi-label">F-Hitung</div>
                    <div className="kpi-value">{fmt(analysis.res.fStat, 4)}</div>
                  </div>
                  <div className="kpi-box">
                    <div className="kpi-label">p-value Model</div>
                    <div className="kpi-value">{fmtP(analysis.res.pValue)}</div>
                  </div>
                </div>
                <div className="table-wrap">
                  <table className="stat-table">
                    <thead>
                      <tr>
                        <th>Koefisien</th>
                        <th className="num">Estimasi (B)</th>
                        <th className="num">Std. Error</th>
                        <th className="num">t-Hitung</th>
                        <th className="num">p-value</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td style={{ fontWeight: 700 }}>Intersep (b₀)</td>
                        <td className="num">{fmt(analysis.res.intercept, 4)}</td>
                        <td className="num">{fmt(analysis.res.seIntercept, 4)}</td>
                        <td className="num">{fmt(analysis.res.tIntercept, 4)}</td>
                        <td className="num">{fmtP(analysis.res.pIntercept)}</td>
                      </tr>
                      <tr>
                        <td style={{ fontWeight: 700 }}>Slope {analysis.res.xName} (b₁)</td>
                        <td className="num">{fmt(analysis.res.slope, 4)}</td>
                        <td className="num">{fmt(analysis.res.seSlope, 4)}</td>
                        <td className="num">{fmt(analysis.res.tSlope, 4)}</td>
                        <td className="num">{fmtP(analysis.res.pSlope)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </>
            )}

            <div
              className={`conclusion-banner ${analysis.res.tolakH0 ? 'reject' : 'keep'}`}
            >
              <div className="conclusion-title">
                Keputusan (α = {alpha}):{' '}
                {analysis.res.tolakH0 ? 'Tolak H₀ (Signifikan)' : 'Gagal Tolak H₀'}
              </div>
              <div style={{ fontSize: 13 }}>{analysis.kesimpulan}</div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
