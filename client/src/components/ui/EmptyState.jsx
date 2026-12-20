import React from 'react';
import { Inbox } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from './cn';

/**
 * Friendly placeholder for an empty list or search with no results.
 *
 * @param {object} props
 * @param {React.ReactNode} [props.title] translated; defaults to common.no_data
 * @param {React.ReactNode} [props.description]
 * @param {React.ElementType} [props.icon] lucide icon component
 * @param {React.ReactNode} [props.action] e.g. a Button
 * @param {string} [props.className]
 */
export default function EmptyState({ title, description, icon: Icon = Inbox, action, className }) {
  const { t } = useTranslation();

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2 rounded-card border border-dashed border-neutral-300 bg-white p-6 text-center',
        className
      )}
    >
      <Icon aria-hidden="true" className="h-8 w-8 text-neutral-600" />
      <p className="text-base font-semibold text-neutral-800">{title ?? t('common.no_data')}</p>
      {description && <p className="max-w-sm text-sm text-neutral-600">{description}</p>}
      {action}
    </div>
  );
}
