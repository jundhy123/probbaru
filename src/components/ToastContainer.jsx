import React from 'react';
import { useData } from '../context/DataContext';

export default function ToastContainer() {
  const { toasts, dismissToast } = useData();

  if (!toasts.length) return null;

  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`toast-item toast-${t.variant}`}
          onClick={() => dismissToast(t.id)}
          role="status"
        >
          <span>{t.message}</span>
          <span style={{ opacity: 0.75, fontSize: 12 }}>✕</span>
        </div>
      ))}
    </div>
  );
}
