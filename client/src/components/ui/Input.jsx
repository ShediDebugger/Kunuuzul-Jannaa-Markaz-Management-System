import React from 'react';
import { cn } from './cn';

const BASE =
  'block w-full min-h-tap rounded-control border border-neutral-300 bg-white px-3 text-base text-neutral-900 placeholder:text-neutral-600 transition-colors focus-visible:border-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700/30 disabled:cursor-not-allowed disabled:bg-neutral-100 aria-[invalid=true]:border-danger aria-[invalid=true]:focus-visible:ring-danger/30';

/**
 * Text input.
 *
 * @param {object} props
 * @param {string} [props.type='text']
 * @param {boolean} [props.invalid] sets aria-invalid and the danger border
 * @param {string} [props.className]
 */
const Input = React.forwardRef(function Input({ className, type = 'text', invalid, ...rest }, ref) {
  return (
    <input
      ref={ref}
      type={type}
      aria-invalid={invalid || undefined}
      className={cn(BASE, className)}
      {...rest}
    />
  );
});

export default Input;
