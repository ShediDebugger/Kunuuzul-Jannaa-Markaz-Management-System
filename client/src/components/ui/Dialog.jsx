import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from './Button';
import FormField from './FormField';
import Textarea from './Textarea';

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Accessible confirm dialog: focus trap, Escape to close, focus restored on
 * close, and an optional reason field. All text is passed in translated.
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {React.ReactNode} props.title
 * @param {React.ReactNode} [props.description]
 * @param {React.ReactNode} [props.children] extra body content
 * @param {() => void} props.onCancel
 * @param {() => void} props.onConfirm
 * @param {React.ReactNode} [props.confirmLabel] defaults to common.save
 * @param {React.ReactNode} [props.cancelLabel] defaults to common.cancel
 * @param {'default'|'danger'} [props.tone='default']
 * @param {boolean} [props.confirmLoading=false]
 * @param {boolean} [props.confirmDisabled=false]
 * @param {{
 *   id: string,
 *   label: React.ReactNode,
 *   placeholder?: string,
 *   value: string,
 *   onChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => void,
 *   error?: React.ReactNode
 * }} [props.reasonField]
 */
export default function Dialog({
  open,
  title,
  description,
  children,
  onCancel,
  onConfirm,
  confirmLabel,
  cancelLabel,
  tone = 'default',
  confirmLoading = false,
  confirmDisabled = false,
  reasonField,
}) {
  const { t } = useTranslation();
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef(null);
  const previouslyFocused = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    previouslyFocused.current = document.activeElement;
    const panel = panelRef.current;
    const getFocusable = () => Array.from(panel?.querySelectorAll(FOCUSABLE) || []);
    (getFocusable()[0] || panel)?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCancel?.();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = getFocusable();
      if (!items.length) {
        event.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocused.current?.focus?.();
    };
  }, [open, onCancel]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-900/50 p-4 animate-fade-in sm:items-center"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel?.();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className="w-full max-w-md rounded-card bg-white p-5 shadow-raised animate-scale-in focus:outline-none"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="text-lg font-bold text-neutral-900">
            {title}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label={t('common.close')}
            className="inline-flex min-h-tap min-w-tap items-center justify-center rounded-control text-neutral-600 hover:bg-neutral-100"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        {description && (
          <p id={descriptionId} className="mt-2 text-base text-neutral-600">
            {description}
          </p>
        )}

        {children}

        {reasonField && (
          <FormField
            id={reasonField.id}
            label={reasonField.label}
            error={reasonField.error}
            className="mt-4"
          >
            <Textarea
              placeholder={reasonField.placeholder}
              value={reasonField.value}
              onChange={reasonField.onChange}
              rows={3}
            />
          </FormField>
        )}

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onCancel}>
            {cancelLabel ?? t('common.cancel')}
          </Button>
          <Button
            variant={tone === 'danger' ? 'danger' : 'primary'}
            loading={confirmLoading}
            disabled={confirmDisabled}
            onClick={onConfirm}
          >
            {confirmLabel ?? t('common.save')}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
