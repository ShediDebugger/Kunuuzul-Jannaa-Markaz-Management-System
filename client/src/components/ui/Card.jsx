import React from 'react';
import { cn } from './cn';

const PADDINGS = {
  none: '',
  sm: 'p-3',
  md: 'p-4 sm:p-5',
  lg: 'p-6',
};

/**
 * Neutral surface container for grouped content.
 *
 * @param {object} props
 * @param {React.ReactNode} props.children
 * @param {'none'|'sm'|'md'|'lg'} [props.padding='md']
 * @param {React.ElementType} [props.as='div']
 * @param {string} [props.className]
 */
export default function Card({ children, padding = 'md', as: Tag = 'div', className, ...rest }) {
  return (
    <Tag
      className={cn(
        'rounded-card border border-neutral-200 bg-white shadow-card',
        PADDINGS[padding],
        className
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}
