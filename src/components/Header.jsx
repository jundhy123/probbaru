import React from 'react';
import { useData } from '../context/DataContext';

export default function Header() {
  const { datasetName, rows, columns, sidebarOpen, setSidebarOpen } = useData();

  return (
    <header className="app-header">
      <div className="header-left">
        <button
          type="button"
          className="menu-toggle-btn"
          aria-label="Buka menu navigasi"
          onClick={() => setSidebarOpen(!sidebarOpen)}
        >
          {sidebarOpen ? '✕' : '☰'}
        </button>
        <div className="brand-wrap">
          <div className="brand-icon">MS</div>
          <div>
            <h1 className="brand-title">MiniStat</h1>
            <p className="brand-subtitle">Pengolah Data Statistik &amp; Uji Hipotesis</p>
          </div>
        </div>
      </div>

      <div className="header-right">
        <div className="dataset-pill" title={datasetName}>
          <span>{datasetName}</span>
          <span className="dataset-pill-meta">
            • {rows.length} baris × {columns.length} var
          </span>
        </div>
      </div>
    </header>
  );
}
