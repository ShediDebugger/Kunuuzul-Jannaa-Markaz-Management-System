import React from 'react';
import { useTranslation } from 'react-i18next';
import Dialog from '../../components/ui/Dialog';

/**
 * Confirmation before deactivating or reactivating a student.
 * The backend status endpoint accepts only `status` - there is no reason field.
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {'active'|'inactive'} props.nextStatus
 * @param {() => void} props.onCancel
 * @param {() => void} props.onConfirm
 */
export default function StatusDialog({ open, nextStatus, onCancel, onConfirm }) {
  const { t } = useTranslation();

  return (
    <Dialog
      open={open}
      title={nextStatus === 'active' ? t('students.reactivate') : t('students.deactivate')}
      description={t('students.status_confirm', { status: t(`common.${nextStatus}`) })}
      onCancel={onCancel}
      onConfirm={onConfirm}
      confirmLabel={t('common.confirm')}
      tone={nextStatus === 'active' ? 'default' : 'danger'}
    />
  );
}
