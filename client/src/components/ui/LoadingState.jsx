import React from 'react';
import { useTranslation } from 'react-i18next';
import Skeleton from './Skeleton';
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
        <div className="space-y-3 rounded-card border border-neutral-200 bg-white p-4">
          <Skeleton className="h-5 w-1/3" />
          <Skeleton className="h-3 w-2/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ) : (
        Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="flex items-center gap-3 rounded-control bg-white p-3">
            <Skeleton className="h-10 w-10 rounded-pill" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3.5 w-2/5" />
              <Skeleton className="h-3 w-1/4" />
            </div>
          </div>
        ))
      )}
    </div>
  );
}
