import React, { createContext, useCallback, useContext, useState } from 'react';
import { SAMPLE_DATASET } from '../utils/dataHelpers';

const DataContext = createContext(null);

export const CHART_PALETTES = {
  ocean: {
    label: 'Ocean Blue',
    colors: ['#2563eb', '#0ea5e9', '#14b8a6', '#6366f1', '#0284c7', '#38bdf8'],
  },
  emerald: {
    label: 'Emerald Mint',
    colors: ['#059669', '#10b981', '#14b8a6', '#0d9488', '#34d399', '#6ee7b7'],
  },
  sunset: {
    label: 'Warm Sunset',
    colors: ['#ea580c', '#f59e0b', '#e11d48', '#f97316', '#ec4899', '#fbbf24'],
  },
  indigo: {
    label: 'Royal Indigo',
    colors: ['#4f46e5', '#7c3aed', '#2563eb', '#9333ea', '#6366f1', '#a855f7'],
  },
};

export const DataProvider = ({ children }) => {
  const [columns, setColumns] = useState(SAMPLE_DATASET.columns);
  const [types, setTypes] = useState(SAMPLE_DATASET.types);
  const [rows, setRows] = useState(SAMPLE_DATASET.rows);
  const [datasetName, setDatasetName] = useState(SAMPLE_DATASET.name);

  const [activePanel, setActivePanel] = useState('data');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [downloadState, setDownloadState] = useState({
    open: false,
    filename: '',
    status: 'preparing', // 'preparing' | 'done'
  });

  const showToast = useCallback((message, variant = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const updateCell = useCallback((rowIdx, colIdx, value) => {
    setRows((prev) =>
      prev.map((row, r) =>
        r === rowIdx ? row.map((cell, c) => (c === colIdx ? value : cell)) : row
      )
    );
  }, []);

  const addRow = useCallback(() => {
    setRows((prev) => [...prev, new Array(columns.length).fill('')]);
  }, [columns.length]);

  const deleteRow = useCallback((rowIdx) => {
    setRows((prev) => prev.filter((_, idx) => idx !== rowIdx));
  }, []);

  const addColumn = useCallback(
    (name, type = 'numerik') => {
      const cleanName = (name || '').trim() || `Var${columns.length + 1}`;
      setColumns((prev) => [...prev, cleanName]);
      setTypes((prev) => [...prev, type]);
      setRows((prev) => prev.map((r) => [...r, '']));
      showToast(`Variabel "${cleanName}" ditambahkan.`, 'success');
    },
    [columns.length, showToast]
  );

  const deleteColumn = useCallback(
    (colIdx) => {
      if (columns.length <= 1) {
        showToast('Minimal harus terdapat 1 variabel dalam dataset.', 'error');
        return;
      }
      const removed = columns[colIdx];
      setColumns((prev) => prev.filter((_, idx) => idx !== colIdx));
      setTypes((prev) => prev.filter((_, idx) => idx !== colIdx));
      setRows((prev) => prev.map((r) => r.filter((_, idx) => idx !== colIdx)));
      showToast(`Variabel "${removed}" dihapus.`, 'info');
    },
    [columns, showToast]
  );

  const renameColumn = useCallback((colIdx, newName) => {
    setColumns((prev) => prev.map((c, idx) => (idx === colIdx ? newName : c)));
  }, []);

  const setColumnType = useCallback((colIdx, newType) => {
    setTypes((prev) => prev.map((t, idx) => (idx === colIdx ? newType : t)));
  }, []);

  const loadDataset = useCallback(
    ({ columns: newCols, types: newTypes, rows: newRows, name }) => {
      setColumns(newCols);
      setTypes(newTypes);
      setRows(newRows);
      setDatasetName(name || 'Dataset Impor');
      showToast(`Berhasil memuat "${name}" (${newRows.length} baris, ${newCols.length} kolom).`, 'success');
    },
    [showToast]
  );

  const loadSampleDataset = useCallback(() => {
    setColumns(SAMPLE_DATASET.columns);
    setTypes(SAMPLE_DATASET.types);
    setRows(SAMPLE_DATASET.rows);
    setDatasetName(SAMPLE_DATASET.name);
    showToast('Dataset contoh berhasil dimuat ulang.', 'success');
  }, [showToast]);

  const clearDataset = useCallback(() => {
    setColumns(['Var1', 'Var2']);
    setTypes(['numerik', 'numerik']);
    setRows([
      ['', ''],
      ['', ''],
      ['', ''],
    ]);
    setDatasetName('Dataset Baru');
    showToast('Tabel data dikosongkan.', 'info');
  }, [showToast]);

  const triggerDownloadModal = useCallback((filename, onExport) => {
    setDownloadState({ open: true, filename, status: 'preparing' });
    setTimeout(() => {
      onExport?.();
      setDownloadState({ open: true, filename, status: 'done' });
      setTimeout(() => {
        setDownloadState((prev) => ({ ...prev, open: false }));
      }, 1300);
    }, 650);
  }, []);

  const closeDownloadModal = useCallback(() => {
    setDownloadState((prev) => ({ ...prev, open: false }));
  }, []);

  return (
    <DataContext.Provider
      value={{
        columns,
        setColumns,
        types,
        setTypes,
        rows,
        setRows,
        datasetName,
        activePanel,
        setActivePanel,
        sidebarOpen,
        setSidebarOpen,
        toasts,
        showToast,
        dismissToast,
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
        downloadState,
        triggerDownloadModal,
        closeDownloadModal,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData harus digunakan di dalam DataProvider.');
  return ctx;
};
