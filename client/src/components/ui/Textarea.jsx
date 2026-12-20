import React from 'react';
import { cn } from './cn';

const BASE =
  'block w-full min-h-24 rounded-control border border-neutral-500 bg-white px-3 py-2 text-base text-neutral-900 placeholder:text-neutral-600 transition-colors focus-visible:border-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700/30 disabled:cursor-not-allowed disabled:bg-neutral-100 aria-[invalid=true]:border-danger';

/**
 * Multi-line text input.
 *
 * @param {object} props
 * @param {number} [props.rows]
 * @param {boolean} [props.invalid]
 * @param {string} [props.className]
 */
const Textarea = React.forwardRef(function Textarea({ className, rows = 3, invalid, ...rest }, ref) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      aria-invalid={invalid || undefined}
      className={cn(BASE, className)}
      {...rest}
    />
  );
});

export default Textarea;
