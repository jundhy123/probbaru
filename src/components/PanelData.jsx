import React, { useRef, useState } from 'react';
import { useData } from '../context/DataContext';
import {
  exportToCSV,
  extractCategoricalColumn,
  extractNumericColumn,
  parseSpreadsheetFile,
} from '../utils/dataHelpers';

export default function PanelData() {
  const {
    columns,
    types,
    rows,
    datasetName,
    updateCell,
    addRow,
    deleteRow,
    addColumn,
    deleteColumn,
    renameColumn,
    setColumnType,
    loadDataset,
    loadSampleDataset,
    clearDataset,
    showToast,
  } = useData();

  const [viewMode, setViewMode] = useState('data'); // 'data' | 'variable'
  const [newColName, setNewColName] = useState('');
  const [newColType, setNewColType] = useState('numerik');
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const handleFile = async (file) => {
    if (!file) return;
    try {
      const parsed = await parseSpreadsheetFile(file);
      loadDataset({ ...parsed, name: file.name });
    } catch (err) {
      showToast(err.message || 'Gagal membaca file.', 'error');
    }
  };

  const handleAddColumn = (e) => {
    e.preventDefault();
    addColumn(newColName, newColType);
    setNewColName('');
  };

  return (
    <section className="panel-stack" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Manajemen Dataset</h2>
          <p className="panel-subtitle">
            Unggah file CSV/Excel atau edit data langsung pada Data View &amp; Variable View.
          </p>
        </div>
        <div className="subtabs">
          <button
            type="button"
            className={`subtab-btn ${viewMode === 'data' ? 'active' : ''}`}
            onClick={() => setViewMode('data')}
          >
            Data View
          </button>
          <button
            type="button"
            className={`subtab-btn ${viewMode === 'variable' ? 'active' : ''}`}
            onClick={() => setViewMode('variable')}
          >
            Variable View
          </button>
        </div>
      </div>

      {/* Upload & Toolbar Card */}
      <div className="card">
        <div
          className={`upload-zone ${isDragOver ? 'dragover' : ''}`}
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragOver(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.tsv,.xlsx,.xls"
            style={{ display: 'none' }}
            onChange={(e) => {
              handleFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <div className="upload-zone-title">
            📂 Klik atau seret file CSV / Excel (.csv, .xlsx, .xls) ke sini
          </div>
          <div className="upload-zone-hint">
            Baris pertama otomatis dibaca sebagai nama variabel dan tipe data dideteksi otomatis.
          </div>
        </div>

        <div className="btn-row" style={{ marginTop: 14, justifyContent: 'space-between' }}>
          <div className="btn-row">
            <button type="button" className="btn btn-primary" onClick={addRow}>
              + Tambah Baris
            </button>
            <button type="button" className="btn" onClick={loadSampleDataset}>
              Muat Dataset Contoh
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                exportToCSV(columns, rows, `${datasetName.replace(/\.[^.]+$/, '')}.csv`);
                showToast('Dataset diekspor sebagai CSV.', 'success');
              }}
            >
              Ekspor CSV
            </button>
          </div>
          <button type="button" className="btn btn-danger-outline" onClick={clearDataset}>
            Kosongkan Tabel
          </button>
        </div>
      </div>

      {/* Add Variable Form */}
      <div className="card">
        <form onSubmit={handleAddColumn} className="btn-row" style={{ gap: 10 }}>
          <input
            type="text"
            className="form-control"
            style={{ maxWidth: 230 }}
            placeholder="Nama variabel baru (mis. NilaiUAS)"
            value={newColName}
            onChange={(e) => setNewColName(e.target.value)}
          />
          <select
            className="form-control"
            style={{ maxWidth: 160 }}
            value={newColType}
            onChange={(e) => setNewColType(e.target.value)}
          >
            <option value="numerik">Numerik</option>
            <option value="kategorik">Kategorik</option>
          </select>
          <button type="submit" className="btn btn-primary">
            + Tambah Variabel
          </button>
        </form>
      </div>

      {viewMode === 'data' ? (
        <div className="card">
          <h3 className="card-title">
            <span>Data View ({rows.length} baris)</span>
            <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-light)' }}>
              Klik sel untuk mengedit nilai secara langsung
            </span>
          </h3>
          <div className="table-wrap" style={{ maxHeight: 460 }}>
            <table className="sheet-table">
              <thead>
                <tr>
                  <th className="sheet-row-num">#</th>
                  {columns.map((col, colIdx) => (
                    <th key={colIdx}>
                      <span>{col}</span>
                      <span className={`col-type-badge ${types[colIdx]}`}>{types[colIdx]}</span>
                    </th>
                  ))}
                  <th style={{ width: 64, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, rowIdx) => (
                  <tr key={rowIdx}>
                    <td className="sheet-row-num">{rowIdx + 1}</td>
                    {columns.map((_, colIdx) => (
                      <td key={colIdx}>
                        <input
                          type="text"
                          className="sheet-input"
                          value={row[colIdx] ?? ''}
                          onChange={(e) => updateCell(rowIdx, colIdx, e.target.value)}
                        />
                      </td>
                    ))}
                    <td style={{ textAlign: 'center', padding: '0 6px' }}>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger-outline"
                        title="Hapus baris"
                        onClick={() => deleteRow(rowIdx)}
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card">
          <h3 className="card-title">Variable View ({columns.length} variabel)</h3>
          <div className="table-wrap">
            <table className="stat-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Nama Variabel</th>
                  <th>Tipe Data</th>
                  <th className="num">Valid (N)</th>
                  <th className="num">Kosong</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {columns.map((col, idx) => {
                  const validCount =
                    types[idx] === 'numerik'
                      ? extractNumericColumn(rows, idx).length
                      : extractCategoricalColumn(rows, idx).length;
                  const missingCount = Math.max(0, rows.length - validCount);
                  return (
                    <tr key={idx}>
                      <td>{idx + 1}</td>
                      <td>
                        <input
                          type="text"
                          className="form-control"
                          style={{ maxWidth: 220 }}
                          value={col}
                          onChange={(e) => renameColumn(idx, e.target.value)}
                        />
                      </td>
                      <td>
                        <select
                          className="form-control"
                          style={{ maxWidth: 160 }}
                          value={types[idx]}
                          onChange={(e) => setColumnType(idx, e.target.value)}
                        >
                          <option value="numerik">Numerik</option>
                          <option value="kategorik">Kategorik</option>
                        </select>
                      </td>
                      <td className="num">{validCount}</td>
                      <td className="num">{missingCount}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger-outline"
                          onClick={() => deleteColumn(idx)}
                        >
                          Hapus
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
