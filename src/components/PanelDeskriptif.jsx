import React, { useMemo, useState } from 'react';
import { useData } from '../context/DataContext';
import { extractCategoricalColumn, extractNumericColumn } from '../utils/dataHelpers';
import { fmt, fmtPersen } from '../utils/format';
import { hitungDeskriptif, tabelFrekuensi } from '../utils/stat/statDasar';

export default function PanelDeskriptif() {
  const { columns, types, rows } = useData();

  const numericIndices = useMemo(
    () => columns.map((_, idx) => idx).filter((idx) => types[idx] === 'numerik'),
    [columns, types]
  );

  const [selectedCols, setSelectedCols] = useState(() => numericIndices);
  const [freqColIdx, setFreqColIdx] = useState(() => (columns.length > 0 ? 0 : -1));

  // Pastikan indeks yang dipilih tetap sinkron ketika kolom berubah
  const activeSelected = useMemo(() => {
    const valid = selectedCols.filter((idx) => idx < columns.length && types[idx] === 'numerik');
    return valid.length ? valid : numericIndices;
  }, [selectedCols, columns.length, types, numericIndices]);

  const activeFreqIdx = freqColIdx >= 0 && freqColIdx < columns.length ? freqColIdx : 0;

  const toggleCol = (idx) => {
    setSelectedCols((prev) =>
      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
    );
  };

  const summaryRows = useMemo(() => {
    return activeSelected.map((idx) => {
      const data = extractNumericColumn(rows, idx);
      return {
        name: columns[idx],
        stats: hitungDeskriptif(data),
      };
    });
  }, [activeSelected, rows, columns]);

  const frequencyData = useMemo(() => {
    if (!columns.length || activeFreqIdx < 0) return [];
    const type = types[activeFreqIdx];
    const values =
      type === 'numerik'
        ? extractNumericColumn(rows, activeFreqIdx)
        : extractCategoricalColumn(rows, activeFreqIdx);
    return tabelFrekuensi(values, type);
  }, [columns.length, activeFreqIdx, types, rows]);

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Statistik Deskriptif &amp; Tabel Frekuensi</h2>
          <p className="panel-subtitle">
            Ringkasan pemusatan, penyebaran, kuartil, skewness, kurtosis, dan distribusi frekuensi.
          </p>
        </div>
      </div>

      {/* Pilih Variabel Numerik */}
      <div className="card">
        <div className="card-title">
          <span>Pilih Variabel Numerik</span>
          <div className="btn-row">
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setSelectedCols(numericIndices)}
            >
              Pilih Semua
            </button>
          </div>
        </div>
        {numericIndices.length === 0 ? (
          <div className="alert-warn">
            Belum ada variabel bertipe <strong>numerik</strong>. Ubah tipe variabel di menu Data &amp; Variabel.
          </div>
        ) : (
          <div className="chip-list">
            {numericIndices.map((idx) => {
              const selected = activeSelected.includes(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  className={`chip-btn ${selected ? 'selected' : ''}`}
                  onClick={() => toggleCol(idx)}
                >
                  {columns[idx]}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Tabel Statistik Deskriptif */}
      {summaryRows.length > 0 && (
        <div className="card">
          <h3 className="card-title">Ringkasan Statistik Deskriptif</h3>
          <div className="table-wrap">
            <table className="stat-table">
              <thead>
                <tr>
                  <th>Variabel</th>
                  <th className="num">N</th>
                  <th className="num">Mean</th>
                  <th className="num">SE Mean</th>
                  <th className="num">Median</th>
                  <th className="num">Modus</th>
                  <th className="num">Std. Dev</th>
                  <th className="num">Varian</th>
                  <th className="num">Min</th>
                  <th className="num">Q1</th>
                  <th className="num">Q3</th>
                  <th className="num">IQR</th>
                  <th className="num">Max</th>
                  <th className="num">Range</th>
                  <th className="num">Skewness</th>
                  <th className="num">Kurtosis</th>
                </tr>
              </thead>
              <tbody>
                {summaryRows.map(({ name, stats }) => (
                  <tr key={name}>
                    <td style={{ fontWeight: 700 }}>{name}</td>
                    <td className="num">{stats.n}</td>
                    <td className="num">{fmt(stats.rata, 3)}</td>
                    <td className="num">{fmt(stats.se, 3)}</td>
                    <td className="num">{fmt(stats.median, 3)}</td>
                    <td className="num">
                      {stats.modus.length
                        ? stats.modus.slice(0, 3).map((m) => fmt(m, 2)).join(', ')
                        : '-'}
                    </td>
                    <td className="num">{fmt(stats.sd, 3)}</td>
                    <td className="num">{fmt(stats.varian, 3)}</td>
                    <td className="num">{fmt(stats.min, 3)}</td>
                    <td className="num">{fmt(stats.q1, 3)}</td>
                    <td className="num">{fmt(stats.q3, 3)}</td>
                    <td className="num">{fmt(stats.iqr, 3)}</td>
                    <td className="num">{fmt(stats.max, 3)}</td>
                    <td className="num">{fmt(stats.range, 3)}</td>
                    <td className="num">{fmt(stats.skewness, 3)}</td>
                    <td className="num">{fmt(stats.kurtosis, 3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tabel Frekuensi */}
      <div className="card">
        <div className="card-title">
          <span>Tabel Distribusi Frekuensi</span>
          <select
            className="form-control"
            style={{ maxWidth: 230 }}
            value={activeFreqIdx}
            onChange={(e) => setFreqColIdx(Number(e.target.value))}
          >
            {columns.map((c, idx) => (
              <option key={idx} value={idx}>
                {c} ({types[idx]})
              </option>
            ))}
          </select>
        </div>

        {frequencyData.length === 0 ? (
          <div className="alert-warn">Tidak ada data valid untuk membentuk tabel frekuensi.</div>
        ) : (
          <div className="table-wrap">
            <table className="stat-table">
              <thead>
                <tr>
                  <th>Kategori / Interval Kelas</th>
                  <th className="num">Frekuensi (f)</th>
                  <th className="num">Persentase</th>
                  <th className="num">Kumulatif</th>
                  <th>Proporsi Visual</th>
                </tr>
              </thead>
              <tbody>
                {frequencyData.map((row, i) => (
                  <tr key={i}>
                    <td style={{ fontWeight: 600 }}>{row.label}</td>
                    <td className="num">{row.frekuensi}</td>
                    <td className="num">{fmtPersen(row.persen, 2)}</td>
                    <td className="num">{fmtPersen(row.kumulatif, 2)}</td>
                    <td>
                      <span className="freq-bar-bg">
                        <span
                          className="freq-bar-fill"
                          style={{ width: `${Math.min(100, row.persen)}%` }}
                        />
                      </span>
                      <span style={{ fontSize: 12, color: 'var(--text-light)' }}>
                        {fmtPersen(row.persen, 1)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
