import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from './Button';
import { cn } from './cn';

/**
 * Page navigation matching the API contract `{ page, limit, total }`.
 * Renders nothing when there is no data.
 *
 * @param {object} props
 * @param {number} props.page 1-based current page
 * @param {number} props.limit rows per page
 * @param {number} props.total total rows reported by the API
 * @param {(page: number) => void} props.onPageChange
 * @param {string} [props.className]
 */
export default function Pagination({ page, limit, total, onPageChange, className }) {
  const { t } = useTranslation();
  const pages = Math.max(1, Math.ceil(total / limit));

  if (!total) return null;

  return (
    <nav
      aria-label={t('common.pagination.page', { page, pages })}
      className={cn(
        'flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between',
        className
      )}
    >
      <p className="text-sm text-neutral-600">{t('common.pagination.total', { total })}</p>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
        >
          <ChevronLeft aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />
          {t('common.pagination.previous')}
        </Button>
        <span className="px-1 text-sm font-medium text-neutral-700">
          {t('common.pagination.page', { page, pages })}
        </span>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pages}
        >
          {t('common.pagination.next')}
          <ChevronRight aria-hidden="true" className="h-4 w-4 rtl:rotate-180" />
        </Button>
      </div>
    </nav>
  );
}
