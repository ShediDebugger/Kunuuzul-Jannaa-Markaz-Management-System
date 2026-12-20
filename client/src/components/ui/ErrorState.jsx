import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from './Button';
import { cn } from './cn';

/**
 * Error panel with an optional retry action.
 *
 * @param {object} props
 * @param {React.ReactNode} [props.title] translated; defaults to common.error
 * @param {React.ReactNode} [props.message] safe, translated explanation
 * @param {() => void} [props.onRetry] shows the retry button when provided
 * @param {string} [props.className]
 */
export default function ErrorState({ title, message, onRetry, className }) {
  const { t } = useTranslation();

  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center gap-2 rounded-card border border-danger/30 bg-danger-soft p-6 text-center',
        className
      )}
    >
      <AlertTriangle aria-hidden="true" className="h-8 w-8 text-danger" />
      <p className="text-base font-semibold text-danger-strong">{title ?? t('common.error')}</p>
      {message && <p className="max-w-sm text-sm text-neutral-700">{message}</p>}
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} className="mt-1">
          {t('common.retry')}
        </Button>
      )}
    </div>
  );
}
