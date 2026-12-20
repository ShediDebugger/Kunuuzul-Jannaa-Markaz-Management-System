import React, { cloneElement, isValidElement } from 'react';
import { cn } from './cn';

/**
 * Wraps a single form control with a label, optional hint and error message.
 * The child receives `id`, `aria-describedby` and `aria-invalid`.
 * All text (label, hint, error) is passed in already translated by the caller.
 *
 * @param {object} props
 * @param {string} props.id
 * @param {React.ReactNode} props.label
 * @param {React.ReactNode} [props.hint]
 * @param {React.ReactNode} [props.error] shown instead of the hint when set
 * @param {boolean} [props.required=false]
 * @param {React.ReactElement} props.children one Input, Select or Textarea
 * @param {string} [props.className]
 */
export default function FormField({
  id,
  label,
  hint,
  error,
  required = false,
  children,
  className,
}) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  const control = isValidElement(children)
    ? cloneElement(children, {
        id,
        required: required || children.props.required,
        'aria-describedby': describedBy,
        'aria-invalid': error ? true : children.props['aria-invalid'],
      })
    : children;

  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={id} className="block text-sm font-semibold text-neutral-800">
        {label}
        {required && (
          <span aria-hidden="true" className="ms-1 text-danger">
            *
          </span>
        )}
      </label>
      {control}
      {hint && !error && (
        <p id={hintId} className="text-sm text-neutral-600">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
