import React from 'react';
import Card from './Card';
import EmptyState from './EmptyState';
import LoadingState from './LoadingState';
import { cn } from './cn';

/**
 * Responsive data table: a real table from the `md` breakpoint up and a stack
 * of cards on phones. Headers and cell content are supplied already translated
 * by the caller.
 *
 * @param {object} props
 * @param {Array<{
 *   key: string,
 *   header: React.ReactNode,
 *   render?: (row: any) => React.ReactNode,
 *   className?: string,
 *   cardHidden?: boolean
 * }>} props.columns column definitions
 * @param {Array<any>} [props.rows=[]]
 * @param {(row: any, index: number) => string|number} [props.rowKey]
 * @param {(row: any) => React.ReactNode} [props.renderCard] custom phone card
 * @param {boolean} [props.loading=false]
 * @param {React.ReactNode} [props.emptyState] defaults to EmptyState
 * @param {React.ReactNode} [props.caption] screen-reader table caption
 * @param {string} [props.className]
 */
export default function DataTable({
  columns,
  rows = [],
  rowKey = (row, index) => row?.id ?? index,
  renderCard,
  loading = false,
  emptyState,
  caption,
  className,
}) {
  if (loading) return <LoadingState className={className} />;
  if (!rows.length) return emptyState ?? <EmptyState />;

  return (
    <div className={className}>
      {/* Phone: one card per row */}
      <ul className="space-y-3 md:hidden">
        {rows.map((row, index) => (
          <li key={rowKey(row, index)}>
            {renderCard ? (
              renderCard(row)
            ) : (
              <Card padding="sm">
                <dl className="space-y-1.5">
                  {columns
                    .filter((column) => !column.cardHidden)
                    .map((column) => (
                      <div key={column.key} className="flex items-start justify-between gap-3">
                        <dt className="text-sm font-semibold text-neutral-500">{column.header}</dt>
                        <dd className="text-end text-base text-neutral-900">
                          {column.render ? column.render(row) : row[column.key]}
                        </dd>
                      </div>
                    ))}
                </dl>
              </Card>
            )}
          </li>
        ))}
      </ul>

      {/* Tablet and desktop: real table */}
      <div className="hidden overflow-x-auto rounded-card border border-neutral-200 bg-white shadow-card md:block">
        <table className="min-w-full divide-y divide-neutral-200">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead className="bg-neutral-50">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={cn(
                    'px-4 py-3 text-start text-sm font-semibold text-neutral-600',
                    column.className
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {rows.map((row, index) => (
              <tr key={rowKey(row, index)} className="hover:bg-neutral-50">
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={cn('px-4 py-3 text-start text-base text-neutral-900', column.className)}
                  >
                    {column.render ? column.render(row) : row[column.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
