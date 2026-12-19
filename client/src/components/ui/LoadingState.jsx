import React from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from './cn';

/**
 * Skeleton placeholder shown while data loads.
 *
 * @param {object} props
 * @param {'list'|'card'} [props.variant='list']
 * @param {number} [props.rows=3] used by the list variant
 * @param {React.ReactNode} [props.label] translated; defaults to common.loading
 * @param {string} [props.className]
 */
export default function LoadingState({ variant = 'list', rows = 3, label, className }) {
  const { t } = useTranslation();

  return (
    <div role="status" aria-live="polite" className={cn('space-y-3', className)}>
      <span className="sr-only">{label ?? t('common.loading')}</span>
      {variant === 'card' ? (
        <div className="h-28 animate-pulse rounded-card bg-neutral-200/70" />
      ) : (
        Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="h-12 animate-pulse rounded-control bg-neutral-200/70" />
        ))
      )}
    </div>
  );
}
