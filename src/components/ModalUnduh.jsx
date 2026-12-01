import React from 'react';
import { useData } from '../context/DataContext';

export default function ModalUnduh() {
  const { downloadState, closeDownloadModal } = useData();

  if (!downloadState.open) return null;

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true">
      <div className="modal-card">
        {downloadState.status === 'preparing' ? (
          <>
            <div className="download-spinner" />
            <h3 style={{ margin: '0 0 6px', fontSize: 17 }}>Menyiapkan Grafik PNG...</h3>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 13 }}>
              Merender kanvas resolusi tinggi untuk <code>{downloadState.filename}</code>
            </p>
          </>
        ) : (
          <>
            <div className="download-check">✓</div>
            <h3 style={{ margin: '0 0 6px', fontSize: 17 }}>Unduhan Berhasil!</h3>
            <p style={{ margin: '0 0 14px', color: 'var(--text-muted)', fontSize: 13 }}>
              File <strong>{downloadState.filename}</strong> telah disimpan ke perangkat Anda.
            </p>
            <button type="button" className="btn btn-primary btn-sm" onClick={closeDownloadModal}>
              Tutup
            </button>
          </>
        )}
      </div>
    </div>
  );
}
