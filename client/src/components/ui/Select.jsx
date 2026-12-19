import React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from './cn';

const BASE =
  'block w-full min-h-tap appearance-none rounded-control border border-neutral-300 bg-white ps-3 pe-10 text-base text-neutral-900 transition-colors focus-visible:border-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700/30 disabled:cursor-not-allowed disabled:bg-neutral-100 aria-[invalid=true]:border-danger';

/**
 * Native select with a decorative chevron.
 *
 * @param {object} props
 * @param {React.ReactNode} props.children option elements
 * @param {boolean} [props.invalid]
 * @param {string} [props.className]
 */
const Select = React.forwardRef(function Select({ className, children, invalid, ...rest }, ref) {
  return (
    <div className={cn('relative', className)}>
      <select ref={ref} aria-invalid={invalid || undefined} className={cn(BASE)} {...rest}>
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 end-3 my-auto h-4 w-4 text-neutral-600"
      />
    </div>
  );
});

export default Select;
