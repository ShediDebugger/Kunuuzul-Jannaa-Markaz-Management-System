import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Dialog from '../../components/ui/Dialog';
import FormField from '../../components/ui/FormField';
import Input from '../../components/ui/Input';

/**
 * Confirmation before deactivating or reactivating a student.
 * The backend now requires a reason (3-255 chars) for both directions.
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {'active'|'inactive'} props.nextStatus
 * @param {() => void} props.onCancel
 * @param {(reason: string) => void} props.onConfirm
 */
export default function StatusDialog({ open, nextStatus, onCancel, onConfirm }) {
  const { t } = useTranslation();
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const confirm = () => {
    const trimmed = reason.trim();
    if (trimmed.length < 3 || trimmed.length > 255) {
      setError(t('students.status_reason_error'));
      return;
    }
    setError('');
    setReason('');
    onConfirm(trimmed);
  };

  return (
    <Dialog
      open={open}
      title={nextStatus === 'active' ? t('students.reactivate') : t('students.deactivate')}
      description={t('students.status_confirm', { status: t(`common.${nextStatus}`) })}
      onCancel={() => { setReason(''); setError(''); onCancel(); }}
      onConfirm={confirm}
      confirmLabel={t('common.confirm')}
      tone={nextStatus === 'active' ? 'default' : 'danger'}
      reasonField={{
        id: 'status-reason',
        label: t('students.status_reason'),
        placeholder: t('students.status_reason_placeholder'),
        value: reason,
        onChange: (event) => setReason(event.target.value),
        error,
      }}
    />
  );
}
