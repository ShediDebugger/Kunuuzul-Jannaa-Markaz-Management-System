import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from './cn';

const ToastContext = createContext(null);

const TONES = {
  success: 'border-success/30 bg-success-soft text-success-strong',
  error: 'border-danger/30 bg-danger-soft text-danger-strong',
  warning: 'border-warning/30 bg-warning-soft text-warning-strong',
  info: 'border-info/30 bg-info-soft text-info-strong',
};

const ICONS = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

function ToastViewport({ toasts, onDismiss }) {
  const { t } = useTranslation();

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[70] flex flex-col items-center gap-2 p-4 sm:items-end"
    >
      {toasts.map((toast) => {
        const Icon = ICONS[toast.type] || Info;
        return (
          <div
            key={toast.id}
            role={toast.type === 'error' ? 'alert' : 'status'}
            className={cn(
              'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-card border p-3 shadow-raised animate-slide-up',
              TONES[toast.type] || TONES.info
            )}
          >
            <Icon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
            <p className="flex-1 text-base">{toast.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label={t('common.close')}
              className="rounded-control p-1 hover:bg-black/5"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Holds the toast queue for the whole app and renders the viewport.
 *
 * @param {object} props
 * @param {React.ReactNode} props.children
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'info') => {
      const id = nextId.current;
      nextId.current += 1;
      setToasts((list) => [...list, { id, message, type }]);
      window.setTimeout(() => dismiss(id), 4000);
      return id;
    },
    [dismiss]
  );

  const value = useMemo(() => ({ showToast, dismiss }), [showToast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

/**
 * Access to the toast queue.
 *
 * @returns {{
 *   showToast: (message: string, type?: 'success'|'error'|'warning'|'info') => number,
 *   dismiss: (id: number) => void
 * }}
 */
export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
