import React from 'react';
import { cn } from './cn';

/**
 * Shimmering skeleton block used while content loads.
 *
 * @param {object} props
 * @param {string} [props.className] size/shape utilities, e.g. "h-4 w-24"
 */
export default function Skeleton({ className }) {
  return (
    <span
      aria-hidden="true"
      className={cn('relative block overflow-hidden rounded-control bg-neutral-200/80', className)}
    >
      <span className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/60 to-transparent rtl:translate-x-full" />
    </span>
  );
}
