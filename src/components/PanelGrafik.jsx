import React, { useEffect, useMemo, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import { CHART_PALETTES, useData } from '../context/DataContext';
import {
  extractCategoricalColumn,
  extractGroupedNumeric,
  extractNumericColumn,
  extractPairedNumeric,
} from '../utils/dataHelpers';
import { fmt } from '../utils/format';
import { rata, tabelFrekuensi } from '../utils/stat/statDasar';
import { ujiRegresi } from '../utils/stat/ujiRegresi';

const whiteBackgroundPlugin = {
  id: 'customCanvasBackgroundColor',
  beforeDraw: (chart) => {
    const { ctx } = chart;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, chart.width, chart.height);
    ctx.restore();
  },
};

const MAX_DOUGHNUT_SLICES = 10;

function buildDoughnutSeries(rows, colIdx, colType, colName) {
  if (colType === 'numerik') {
    const vals = extractNumericColumn(rows, colIdx);
    const freq = tabelFrekuensi(vals, 'numerik').filter((f) => f.frekuensi > 0);
    const isBinned = freq.some((f) => f.batasBawah !== undefined);
    return {
      slices: freq,
      defaultTitle: `Proporsi Distribusi ${colName}`,
      subtitle: isBinned ? `Dikelompokkan ke dalam ${freq.length} interval kelas` : '',
    };
  }

  const vals = extractCategoricalColumn(rows, colIdx);
  const freq = tabelFrekuensi(vals, 'kategorik');
  if (freq.length <= MAX_DOUGHNUT_SLICES) {
    return {
      slices: freq,
      defaultTitle: `Proporsi Kategori ${colName}`,
      subtitle: '',
    };
  }

  const topCount = MAX_DOUGHNUT_SLICES - 1;
  const topSlices = freq.slice(0, topCount);
  const otherFreq = freq.slice(topCount).reduce((sum, item) => sum + item.frekuensi, 0);

  return {
    slices: [...topSlices, { label: 'Lainnya', frekuensi: otherFreq }],
    defaultTitle: `Proporsi Kategori ${colName}`,
    subtitle: `Menampilkan ${topCount} kategori teratas + Lainnya (dari ${freq.length} kategori)`,
  };
}

export default function PanelGrafik() {
  const { columns, types, rows, triggerDownloadModal, showToast } = useData();

  const numCols = useMemo(
    () => columns.map((name, idx) => ({ name, idx })).filter((c) => types[c.idx] === 'numerik'),
    [columns, types]
  );

  const firstNum = numCols[0]?.idx ?? 0;
  const secondNum = numCols[1]?.idx ?? firstNum;

  const [chartType, setChartType] = useState('histogram');
  const [colX, setColX] = useState(firstNum);
  const [colY, setColY] = useState(secondNum);
  const [paletteKey, setPaletteKey] = useState('ocean');
  const [customTitle, setCustomTitle] = useState('');
  const [showLegend, setShowLegend] = useState(true);
  const [showGrid, setShowGrid] = useState(true);

  const canvasRef = useRef(null);
  const chartInstanceRef = useRef(null);

  const safeX = colX >= 0 && colX < columns.length ? colX : firstNum;
  const safeY = colY >= 0 && colY < columns.length ? colY : secondNum;

  const chartConfig = useMemo(() => {
    const palette = CHART_PALETTES[paletteKey]?.colors || CHART_PALETTES.ocean.colors;

    if (chartType === 'histogram') {
      const vals = extractNumericColumn(rows, safeX);
      const bins = tabelFrekuensi(vals, 'numerik');
      return {
        type: 'bar',
        data: {
          labels: bins.map((b) => b.label),
          datasets: [
            {
              label: `Frekuensi ${columns[safeX]}`,
              data: bins.map((b) => b.frekuensi),
              backgroundColor: `${palette[0]}cc`,
              borderColor: palette[0],
              borderWidth: 1.5,
              borderRadius: 4,
              barPercentage: 0.96,
              categoryPercentage: 0.96,
            },
          ],
        },
        defaultTitle: `Histogram Distribusi ${columns[safeX]}`,
        xLabel: columns[safeX],
        yLabel: 'Frekuensi',
      };
    }

    if (chartType === 'bar') {
      if (types[safeX] === 'kategorik' && types[safeY] === 'numerik') {
        const grouped = extractGroupedNumeric(rows, safeY, safeX);
        return {
          type: 'bar',
          data: {
            labels: grouped.map((g) => g.name),
            datasets: [
              {
                label: `Rata-rata ${columns[safeY]}`,
                data: grouped.map((g) => rata(g.values)),
                backgroundColor: grouped.map((_, i) => `${palette[i % palette.length]}cc`),
                borderColor: grouped.map((_, i) => palette[i % palette.length]),
                borderWidth: 1.5,
                borderRadius: 6,
              },
            ],
          },
          defaultTitle: `Perbandingan Rata-Rata ${columns[safeY]} per ${columns[safeX]}`,
          xLabel: columns[safeX],
          yLabel: `Mean ${columns[safeY]}`,
        };
      }

      const vals = extractCategoricalColumn(rows, safeX);
      const freq = tabelFrekuensi(vals, 'kategorik');
      return {
        type: 'bar',
        data: {
          labels: freq.map((f) => f.label),
          datasets: [
            {
              label: `Frekuensi ${columns[safeX]}`,
              data: freq.map((f) => f.frekuensi),
              backgroundColor: freq.map((_, i) => `${palette[i % palette.length]}cc`),
              borderColor: freq.map((_, i) => palette[i % palette.length]),
              borderWidth: 1.5,
              borderRadius: 6,
            },
          ],
        },
        defaultTitle: `Diagram Batang ${columns[safeX]}`,
        xLabel: columns[safeX],
        yLabel: 'Frekuensi',
      };
    }

    if (chartType === 'scatter') {
      const { x, y } = extractPairedNumeric(rows, safeX, safeY);
      const points = x.map((xi, i) => ({ x: xi, y: y[i] }));
      const datasets = [
        {
          type: 'scatter',
          label: `${columns[safeX]} vs ${columns[safeY]}`,
          data: points,
          backgroundColor: `${palette[0]}cc`,
          borderColor: palette[0],
          pointRadius: 5,
          pointHoverRadius: 7,
        },
      ];

      let subtitle = '';
      if (x.length >= 3) {
        try {
          const reg = ujiRegresi(x, y);
          const minX = Math.min(...x);
          const maxX = Math.max(...x);
          datasets.push({
            type: 'line',
            label: `Garis Regresi (R² = ${fmt(reg.rSquared, 3)})`,
            data: [
              { x: minX, y: reg.intercept + reg.slope * minX },
              { x: maxX, y: reg.intercept + reg.slope * maxX },
            ],
            borderColor: palette[2] || '#e11d48',
            borderWidth: 2,
            pointRadius: 0,
            fill: false,
          });
          subtitle = `ŷ = ${fmt(reg.intercept, 2)} ${reg.slope >= 0 ? '+' : '−'} ${fmt(Math.abs(reg.slope), 2)}x  |  R² = ${fmt(reg.rSquared, 3)}`;
        } catch {
          // Lewati garis regresi jika varian X nol
        }
      }

      return {
        type: 'scatter',
        data: { datasets },
        defaultTitle: `Scatter Plot ${columns[safeX]} vs ${columns[safeY]}`,
        subtitle,
        xLabel: columns[safeX],
        yLabel: columns[safeY],
      };
    }

    if (chartType === 'line') {
      const vals = extractNumericColumn(rows, safeX);
      return {
        type: 'line',
        data: {
          labels: vals.map((_, i) => `#${i + 1}`),
          datasets: [
            {
              label: columns[safeX],
              data: vals,
              borderColor: palette[0],
              backgroundColor: `${palette[0]}22`,
              borderWidth: 2.2,
              tension: 0.25,
              fill: true,
              pointRadius: 3.5,
            },
          ],
        },
        defaultTitle: `Grafik Garis ${columns[safeX]}`,
        xLabel: 'Observasi ke-',
        yLabel: columns[safeX],
      };
    }

    // Pie / Doughnut
    const { slices, defaultTitle, subtitle } = buildDoughnutSeries(
      rows,
      safeX,
      types[safeX],
      columns[safeX]
    );
    return {
      type: 'doughnut',
      data: {
        labels: slices.map((f) => f.label),
        datasets: [
          {
            label: columns[safeX],
            data: slices.map((f) => f.frekuensi),
            backgroundColor: slices.map((_, i) => palette[i % palette.length]),
            borderColor: '#ffffff',
            borderWidth: 2,
          },
        ],
      },
      defaultTitle,
      subtitle: slices.length ? subtitle : 'Tidak ada data valid untuk ditampilkan.',
      hideAxes: true,
    };
  }, [chartType, rows, columns, types, safeX, safeY, paletteKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }

    const titleText = customTitle.trim() || chartConfig.defaultTitle;

    chartInstanceRef.current = new Chart(canvas, {
      type: chartConfig.type,
      data: chartConfig.data,
      plugins: [whiteBackgroundPlugin],
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: showLegend,
            position: 'top',
            labels: {
              boxWidth: 14,
              padding: 12,
            },
          },
          tooltip:
            chartConfig.type === 'doughnut'
              ? {
                  callbacks: {
                    label: (context) => {
                      const val = Number(context.parsed) || 0;
                      const dataArr = context.dataset?.data || [];
                      const total = dataArr.reduce((sum, n) => sum + Number(n || 0), 0);
                      const pct = total > 0 ? ((val / total) * 100).toFixed(1) : '0.0';
                      return ` ${context.label}: ${val} (${pct}%)`;
                    },
                  },
                }
              : {},
          title: {
            display: true,
            text: titleText,
            font: { size: 15, weight: 'bold' },
            color: '#0f172a',
          },
          subtitle: chartConfig.subtitle
            ? {
                display: true,
                text: chartConfig.subtitle,
                color: '#475569',
                font: { size: 12 },
              }
            : { display: false },
        },
        scales: chartConfig.hideAxes
          ? {}
          : {
              x: {
                grid: { display: showGrid, color: '#f1f5f9' },
                title: { display: Boolean(chartConfig.xLabel), text: chartConfig.xLabel },
              },
              y: {
                beginAtZero: chartType !== 'scatter',
                grid: { display: showGrid, color: '#e2e8f0' },
                title: { display: Boolean(chartConfig.yLabel), text: chartConfig.yLabel },
              },
            },
      },
    });

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
    };
  }, [chartConfig, customTitle, showLegend, showGrid, chartType]);

  const handleDownloadPNG = () => {
    const canvas = canvasRef.current;
    if (!canvas) {
      showToast('Kanvas grafik belum siap.', 'error');
      return;
    }
    const filename = `ministat-${chartType}-${Date.now()}.png`;
    triggerDownloadModal(filename, () => {
      const link = document.createElement('a');
      link.download = filename;
      link.href = canvas.toDataURL('image/png', 1.0);
      link.click();
    });
  };

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Visualisasi Grafik Interaktif</h2>
          <p className="panel-subtitle">
            Buat histogram, diagram batang, scatter plot regresi, grafik garis, atau diagram proporsi.
          </p>
        </div>
        <button type="button" className="btn btn-success" onClick={handleDownloadPNG}>
          ⬇ Unduh Grafik (PNG)
        </button>
      </div>

      {/* Konfigurasi Grafik */}
      <div className="card">
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">Jenis Grafik</label>
            <select
              className="form-control"
              value={chartType}
              onChange={(e) => setChartType(e.target.value)}
            >
              <option value="histogram">Histogram Distribusi (Numerik)</option>
              <option value="bar">Diagram Batang / Mean Kelompok</option>
              <option value="scatter">Scatter Plot + Garis Regresi</option>
              <option value="line">Grafik Garis Observasi</option>
              <option value="pie">Diagram Donat (Proporsi Kategori)</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">
              {chartType === 'scatter' ? 'Variabel Sumbu X (Numerik)' : 'Variabel Utama'}
            </label>
            <select
              className="form-control"
              value={safeX}
              onChange={(e) => setColX(Number(e.target.value))}
            >
              {columns.map((c, idx) => (
                <option key={idx} value={idx}>
                  {c} ({types[idx]})
                </option>
              ))}
            </select>
          </div>

          {(chartType === 'scatter' || chartType === 'bar') && (
            <div className="form-group">
              <label className="form-label">
                {chartType === 'scatter'
                  ? 'Variabel Sumbu Y (Numerik)'
                  : 'Variabel Nilai (Opsional jika X Kategorik)'}
              </label>
              <select
                className="form-control"
                value={safeY}
                onChange={(e) => setColY(Number(e.target.value))}
              >
                {columns.map((c, idx) => (
                  <option key={idx} value={idx}>
                    {c} ({types[idx]})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Palet Warna</label>
            <select
              className="form-control"
              value={paletteKey}
              onChange={(e) => setPaletteKey(e.target.value)}
            >
              {Object.entries(CHART_PALETTES).map(([key, val]) => (
                <option key={key} value={key}>
                  {val.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Judul Grafik Kustom</label>
            <input
              type="text"
              className="form-control"
              placeholder="Kosongkan untuk judul otomatis"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
            />
          </div>
        </div>

        <div className="btn-row" style={{ marginTop: 12 }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={showLegend}
              onChange={(e) => setShowLegend(e.target.checked)}
            />
            <span>Tampilkan Legenda</span>
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={showGrid}
              onChange={(e) => setShowGrid(e.target.checked)}
            />
            <span>Tampilkan Garis Grid</span>
          </label>
        </div>
      </div>

      {/* Kanvas Grafik */}
      <div className="card">
        <div className="chart-container">
          <canvas ref={canvasRef} />
        </div>
      </div>
    </section>
  );
}
