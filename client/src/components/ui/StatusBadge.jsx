import React from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from './cn';

const TONES = {
  active: 'border-success/30 bg-success-soft text-success-strong',
  approved: 'border-success/30 bg-success-soft text-success-strong',
  success: 'border-success/30 bg-success-soft text-success-strong',
  pending: 'border-warning/30 bg-warning-soft text-warning-strong',
  warning: 'border-warning/30 bg-warning-soft text-warning-strong',
  blocked: 'border-danger/30 bg-danger-soft text-danger-strong',
  rejected: 'border-danger/30 bg-danger-soft text-danger-strong',
  inactive: 'border-danger/30 bg-danger-soft text-danger-strong',
  error: 'border-danger/30 bg-danger-soft text-danger-strong',
  info: 'border-info/30 bg-info-soft text-info-strong',
};

/**
 * Small colored status pill.
 * The label is `common.<status>` when that translation exists, otherwise the
 * raw status; `label` always wins.
 *
 * @param {object} props
 * @param {string} props.status e.g. "active", "pending", "blocked"
 * @param {React.ReactNode} [props.label] overrides the translated label
 * @param {string} [props.className]
 */
export default function StatusBadge({ status, label, className }) {
  const { t, i18n } = useTranslation();
  const key = `common.${status}`;
  const text = label ?? (i18n.exists(key) ? t(key) : status);

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-pill border px-2.5 py-1 text-sm font-semibold',
        TONES[status] || 'border-neutral-200 bg-neutral-100 text-neutral-700',
        className
      )}
    >
      {text}
    </span>
  );
}
