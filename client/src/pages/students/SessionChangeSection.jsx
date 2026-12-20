import React from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../../components/ui/Button';
import FormField from '../../components/ui/FormField';
import Textarea from '../../components/ui/Textarea';
import { useStudentsPage } from './StudentsPageContext';

/** Admin-only next-month session change; behavior and payload are unchanged. */
export default function SessionChangeSection() {
  const { t } = useTranslation();
  const {
    hasRole, sessionId, originalSessionId, sessionChangeReason, setSessionChangeReason,
    handleScheduleSessionChange, isSubmitting,
  } = useStudentsPage();

  if (!hasRole('admin') || Number(sessionId) === Number(originalSessionId)) return null;

  return (
    <div className="space-y-2 rounded-card border border-warning/30 bg-warning-soft p-4">
      <p className="text-sm text-warning-strong">{t('students.session_change_note')}</p>
      <FormField id="session-change-reason" label={t('students.session_change_reason')} required>
        <Textarea
          id="session-change-reason"
          rows={2}
          maxLength={255}
          required
          value={sessionChangeReason}
          onChange={(event) => setSessionChangeReason(event.target.value)}
        />
      </FormField>
      <Button
        type="button"
        variant="secondary"
        loading={isSubmitting}
        disabled={!sessionChangeReason.trim()}
        onClick={handleScheduleSessionChange}
      >
        {t('students.schedule_session_change')}
      </Button>
    </div>
  );
}
