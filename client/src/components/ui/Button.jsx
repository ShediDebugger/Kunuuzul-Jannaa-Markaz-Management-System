import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from './cn';

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-control font-semibold transition duration-150 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100';

const VARIANTS = {
  primary: 'bg-brand-700 text-white hover:bg-brand-800 focus-visible:ring-brand-700',
  secondary:
    'border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-100 focus-visible:ring-brand-700',
  ghost: 'text-neutral-700 hover:bg-neutral-100 focus-visible:ring-brand-700',
  danger: 'bg-danger text-white hover:bg-danger-strong focus-visible:ring-danger',
  accent:
    'border border-accent-300 bg-accent-100 text-accent-900 hover:bg-accent-200 focus-visible:ring-accent-700',
};

const SIZES = {
  sm: 'min-h-tap px-3 text-sm',
  md: 'min-h-tap px-4 text-base',
  lg: 'min-h-12 px-5 text-base',
};

/**
 * Primary action button. All touch targets are at least 44px tall.
 *
 * @param {object} props
 * @param {React.ReactNode} props.children already-translated content
 * @param {'primary'|'secondary'|'ghost'|'danger'|'accent'} [props.variant='primary']
 * @param {'sm'|'md'|'lg'} [props.size='md']
 * @param {boolean} [props.loading=false] shows a spinner and disables the button
 * @param {boolean} [props.disabled]
 * @param {'button'|'submit'|'reset'} [props.type='button']
 * @param {string} [props.className]
 */
const Button = React.forwardRef(function Button(
  { children, variant = 'primary', size = 'md', loading = false, disabled, className, type = 'button', ...rest },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(BASE, VARIANTS[variant], SIZES[size], className)}
      {...rest}
    >
      {loading && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
});

export default Button;
