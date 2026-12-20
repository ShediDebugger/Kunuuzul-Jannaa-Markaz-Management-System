import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { History, X } from 'lucide-react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import EmptyState from '../../components/ui/EmptyState';
import NoAccess from '../../components/NoAccess';
import StatusBadge from '../../components/ui/StatusBadge';
import { PrivatePhoto } from '../../components/PrivatePhoto';
import { useStudentsPage } from './StudentsPageContext';

const TABS = [
  { key: 'information', labelKey: 'students.tab_information' },
  { key: 'guardian', labelKey: 'students.tab_guardian' },
  { key: 'history', labelKey: 'students.history' },
];

/** Read-only student profile with tabs; the backend still enforces access. */
export default function StudentProfile() {
  const { t } = useTranslation();
  const {
    isProfileOpen, setIsProfileOpen, selectedStudent, hasRole, canReadPhotos,
    formatDateWithPref,
  } = useStudentsPage();
  const [tab, setTab] = useState('information');

  if (!isProfileOpen || !selectedStudent) return null;

  const student = selectedStudent;
  const canSeeExtras = hasRole('admin', 'teacher', 'parent', 'student');
  const canSeePayments = hasRole('admin', 'parent');
  const tabs = [
    ...TABS,
    ...(canSeeExtras ? [
      { key: 'attendance', labelKey: 'nav.attendance' },
      { key: 'quran', labelKey: 'nav.quran_progress' },
      { key: 'grades', labelKey: 'nav.grades' },
    ] : []),
    ...(canSeePayments ? [{ key: 'payments', labelKey: 'nav.fees' }] : []),
  ];

  const Info = ({ label, value }) => (
    <div className="rounded-control bg-neutral-50 p-3">
      <p className="text-sm text-neutral-600">{label}</p>
      <p className="mt-1 break-words text-base font-semibold text-neutral-900">{value || '—'}</p>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-900/50 sm:items-center sm:p-4">
      <Card className="flex max-h-[95vh] w-full max-w-xl flex-col overflow-hidden rounded-b-none sm:rounded-card">
        <div className="flex items-start justify-between gap-3 border-b border-neutral-200 p-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-pill border border-neutral-200 bg-brand-50 text-lg font-bold text-brand-800">
              {student.photo_url && canReadPhotos ? (
                <PrivatePhoto entity="students" id={student.id} alt={student.full_name} className="h-full w-full object-cover" />
              ) : (
                <span aria-hidden="true">{(student.full_name || '').charAt(0)}</span>
              )}
            </span>
            <div className="min-w-0 text-start">
              <h2 className="truncate text-xl font-semibold text-neutral-900">{student.full_name}</h2>
              <p className="font-mono text-sm tabular-nums text-neutral-600">{student.registration_number}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <StatusBadge status={student.status} />
                {student.dob_is_estimated && <StatusBadge status="warning" label={t('students.dob_estimated_badge')} />}
                <span className="text-sm text-neutral-600">{student.level_name} ({student.level_code})</span>
                <span className="text-sm text-neutral-600">{student.session_name}</span>
              </div>
            </div>
          </div>
          <Button variant="ghost" size="sm" aria-label={t('common.close')} onClick={() => setIsProfileOpen(false)}>
            <X aria-hidden="true" className="h-5 w-5" />
          </Button>
        </div>

        <div className="flex gap-1 overflow-x-auto border-b border-neutral-200 px-4 py-2 text-sm">
          {tabs.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              aria-current={tab === item.key ? 'page' : undefined}
              className={`min-h-tap whitespace-nowrap rounded-control px-3 font-semibold transition-colors ${
                tab === item.key ? 'bg-brand-50 text-brand-900' : 'text-neutral-600 hover:bg-neutral-100'
              }`}
            >
              {t(item.labelKey)}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {tab === 'information' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Info label={t('students.level_track')} value={`${student.level_name || ''} (${student.level_code || ''}) - ${student.track || ''}`} />
              <Info label={t('students.section_session')} value={`${student.section_name || t('students.unassigned')} - ${student.session_name || ''}`} />
              <Info label={t('students.current_juz')} value={`${t('students.juz_value', { juz: student.current_juz })}`} />
              <Info label={t('students.reg_date')} value={student.registration_date ? formatDateWithPref(student.registration_date) : ''} />
              <Info label={t('students.home_number')} value={student.home_number} />
              <Info label={t('students.kebele')} value={student.kebele} />
              <Info label={t('students.specific_place')} value={student.specific_place} />
              <p className="col-span-full text-sm text-neutral-600">{t('students.juz_note')}</p>
            </div>
          )}

          {tab === 'guardian' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Info label={t('students.guardian_name')} value={student.guardian_name} />
              <Info label={t('students.guardian_phone')} value={student.guardian_phone} />
            </div>
          )}

          {tab === 'history' && (
            <div className="space-y-2">
              {!student.audit_history?.length && <EmptyState title={t('students.no_history')} />}
              {student.audit_history?.map((log, index) => (
                <div key={index} className="rounded-control border border-neutral-200 bg-white p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-neutral-900">{log.action} · {log.table_name}</span>
                    <time className="text-sm text-neutral-600">{formatDateWithPref(log.created_at)}</time>
                  </div>
                  <p className="mt-1 text-sm text-neutral-600">
                    {t('students.history_by', { actor: log.actor_name || log.username || t('students.system_actor') })}
                  </p>
                </div>
              ))}
            </div>
          )}

          {['attendance', 'quran', 'grades', 'payments'].includes(tab) && (
            <EmptyState
              icon={tab === 'history' ? History : undefined}
              title={t('students.tab_data_elsewhere', { tab: t(tabs.find((item) => item.key === tab)?.labelKey || '') })}
            />
          )}
        </div>

        <div className="border-t border-neutral-200 p-4 text-end">
          <Button variant="secondary" onClick={() => setIsProfileOpen(false)}>{t('common.close')}</Button>
        </div>
      </Card>
    </div>
  );
}

export { NoAccess };
