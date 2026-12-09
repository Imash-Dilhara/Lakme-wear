import { useState, useCallback, useEffect, useRef } from 'react';
import { AlertContext } from './useAlert';
import './AlertModal.css';

export function AlertProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const resolverRef = useRef(null);

  const closeDialog = useCallback((result) => {
    setDialog(null);
    if (resolverRef.current) {
      const resolve = resolverRef.current;
      resolverRef.current = null;
      resolve(result);
    }
  }, []);

  const showAlert = useCallback((options) => {
    const config = typeof options === 'string'
      ? { message: options }
      : options;

    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setDialog({
        mode: 'alert',
        type: config.type || 'info',
        title: config.title || defaultTitleFor(config.type || 'info'),
        message: config.message || '',
        confirmText: config.confirmText || 'OK',
      });
    });
  }, []);

  const showConfirm = useCallback((options) => {
    const config = typeof options === 'string'
      ? { message: options }
      : options;

    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setDialog({
        mode: 'confirm',
        type: config.danger ? 'danger' : (config.type || 'warning'),
        title: config.title || 'Please Confirm',
        message: config.message || '',
        confirmText: config.confirmText || 'Confirm',
        cancelText: config.cancelText || 'Cancel',
        danger: Boolean(config.danger),
      });
    });
  }, []);

  useEffect(() => {
    if (!dialog) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeDialog(dialog.mode === 'confirm' ? false : true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dialog, closeDialog]);

  return (
    <AlertContext.Provider value={{ showAlert, showConfirm }}>
      {children}

      {dialog && (
        <div
          className="lakme-alert-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lakme-alert-title"
          onClick={() => {
            if (dialog.mode === 'alert') closeDialog(true);
          }}
        >
          <div
            className={`lakme-alert-card lakme-alert-card--${dialog.type}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="lakme-alert-top-bar" />
            <div className="lakme-alert-body">
              <div className="lakme-alert-icon" aria-hidden="true">
                <AlertIcon type={dialog.type} />
              </div>

              <span className="lakme-alert-eyebrow">LAKME Studio</span>
              <h3 id="lakme-alert-title" className="lakme-alert-title">
                {dialog.title}
              </h3>
              <p className="lakme-alert-message">{dialog.message}</p>

              <div className="lakme-alert-actions">
                {dialog.mode === 'confirm' && (
                  <button
                    type="button"
                    className="lakme-alert-btn lakme-alert-btn--cancel"
                    onClick={() => closeDialog(false)}
                  >
                    {dialog.cancelText}
                  </button>
                )}
                <button
                  type="button"
                  autoFocus
                  className={`lakme-alert-btn ${dialog.danger ? 'lakme-alert-btn--danger' : 'lakme-alert-btn--primary'}`}
                  onClick={() => closeDialog(true)}
                >
                  {dialog.confirmText}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AlertContext.Provider>
  );
}

function defaultTitleFor(type) {
  switch (type) {
    case 'success':
      return 'Success';
    case 'error':
      return 'Something Went Wrong';
    case 'warning':
      return 'Notice';
    default:
      return 'Notification';
  }
}

function AlertIcon({ type }) {
  if (type === 'success') {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    );
  }
  if (type === 'error' || type === 'danger') {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="9" />
        <line x1="12" y1="8" x2="12" y2="12.5" />
        <circle cx="12" cy="16" r="0.8" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="12" r="9" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <circle cx="12" cy="8" r="0.8" fill="currentColor" />
    </svg>
  );
}
