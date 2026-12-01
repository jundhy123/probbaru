import React from 'react';
import { useData } from '../context/DataContext';

const MENU_ITEMS = [
  {
    id: 'data',
    icon: '📊',
    title: 'Data & Variabel',
    desc: 'Impor CSV/Excel, Data View, Variable View',
  },
  {
    id: 'deskriptif',
    icon: '📐',
    title: 'Statistik Deskriptif',
    desc: 'Mean, Median, SD, Kuartil & Frekuensi',
  },
  {
    id: 'uji',
    icon: '🧪',
    title: 'Uji Hipotesis',
    desc: 't-Test, ANOVA, Shapiro-Wilk, Korelasi, Regresi',
  },
  {
    id: 'grafik',
    icon: '📈',
    title: 'Visualisasi Grafik',
    desc: 'Histogram, Bar, Scatter, Line, Pie & PNG',
  },
];

export default function Sidebar() {
  const { activePanel, setActivePanel, sidebarOpen, setSidebarOpen, rows, columns, types } =
    useData();

  const numCount = types.filter((t) => t === 'numerik').length;
  const catCount = types.filter((t) => t === 'kategorik').length;

  const handleSelect = (id) => {
    setActivePanel(id);
    setSidebarOpen(false);
  };

  return (
    <>
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />
      <aside className={`app-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div>
          <div className="sidebar-section-label">Menu Analisis</div>
          <nav className="sidebar-nav">
            {MENU_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${activePanel === item.id ? 'active' : ''}`}
                onClick={() => handleSelect(item.id)}
              >
                <span className="nav-item-icon">{item.icon}</span>
                <span>
                  <div className="nav-item-title">{item.title}</div>
                  <div className="nav-item-desc">{item.desc}</div>
                </span>
              </button>
            ))}
          </nav>
        </div>

        <div className="sidebar-status-card">
          <h4 className="status-card-title">Status Dataset Aktif</h4>
          <div className="status-grid">
            <div className="status-stat">
              <div className="status-stat-val">{rows.length}</div>
              <div className="status-stat-lbl">Observasi</div>
            </div>
            <div className="status-stat">
              <div className="status-stat-val">{columns.length}</div>
              <div className="status-stat-lbl">Variabel</div>
            </div>
            <div className="status-stat">
              <div className="status-stat-val">{numCount}</div>
              <div className="status-stat-lbl">Numerik</div>
            </div>
            <div className="status-stat">
              <div className="status-stat-val">{catCount}</div>
              <div className="status-stat-lbl">Kategorik</div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
