import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle, Edit, Eye, Power, User, XCircle } from 'lucide-react';
import { PrivatePhoto } from '../../components/PrivatePhoto';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import DataTable from '../../components/ui/DataTable';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import LoadingState from '../../components/ui/LoadingState';
import Pagination from '../../components/ui/Pagination';
import StatusBadge from '../../components/ui/StatusBadge';
import StatusDialog from './StatusDialog';
import { useStudentsPage } from './StudentsPageContext';

/** Photo when the role may read media, otherwise initials. */
function StudentAvatar({ student, canReadPhotos }) {
  const initials = (student.full_name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-pill border border-neutral-200 bg-neutral-100 text-sm font-bold text-neutral-700">
      {student.photo_url && canReadPhotos ? (
        <PrivatePhoto
          entity="students"
          id={student.id}
          alt={student.full_name}
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{initials || <User className="h-4 w-4" />}</span>
      )}
    </span>
  );
}

/** Student registry: table from md up, cards on phones. */
export default function StudentList() {
  const { t } = useTranslation();
  const {
    students, total, pageSize, page, setPage, loading, listError,
    activeTab, canReadPhotos, canViewProfile, canManageStudents, canReviewRegistrations,
    handleOpenProfile, handleReviewRegistration, handleOpenEdit, handleToggleStatus, fetchStudents,
  } = useStudentsPage();

  const [statusTarget, setStatusTarget] = useState(null);
  const showActions = canViewProfile || (activeTab === 'pending' ? canReviewRegistrations : canManageStudents);

  const renderActions = (student) => (
    <div className="flex flex-wrap items-center gap-1.5">
      {canViewProfile && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => handleOpenProfile(student)}
          aria-label={`${t('students.view_profile')}: ${student.full_name}`}
        >
          <Eye className="h-4 w-4" aria-hidden="true" />
        </Button>
      )}
      {activeTab === 'pending' && canReviewRegistrations && (
        <>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleReviewRegistration(student, 'approved')}
            aria-label={t('students.approve_registration')}
          >
            <CheckCircle className="h-4 w-4 text-success" aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleReviewRegistration(student, 'rejected')}
            aria-label={t('students.reject_registration')}
          >
            <XCircle className="h-4 w-4 text-danger" aria-hidden="true" />
          </Button>
        </>
      )}
      {activeTab !== 'pending' && canManageStudents && (
        <>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleOpenEdit(student)}
            aria-label={t('common.edit')}
          >
            <Edit className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setStatusTarget(student)}
            aria-label={student.status === 'active' ? t('students.deactivate') : t('students.reactivate')}
          >
            <Power className="h-4 w-4" aria-hidden="true" />
          </Button>
        </>
      )}
    </div>
  );

  const columns = [
    {
      key: 'student',
      header: t('students.full_name'),
      render: (student) => (
        <div className="flex items-center gap-2">
          <StudentAvatar student={student} canReadPhotos={canReadPhotos} />
          <div className="min-w-0">
            <p className="truncate font-semibold text-neutral-900">{student.full_name}</p>
            <p className="font-mono tabular-nums text-sm text-neutral-600">{student.registration_number}</p>
          </div>
        </div>
      ),
    },
    { key: 'level', header: t('students.level'), render: (student) => student.level_code || '—' },
    { key: 'session', header: t('students.session'), render: (student) => student.session_name || '—' },
    {
      key: 'status',
      header: t('common.status'),
      render: (student) => <StatusBadge status={student.status} />,
    },
    ...(showActions
      ? [{
          key: 'actions',
          header: t('common.actions'),
          cardHidden: true,
          render: renderActions,
        }]
      : []),
  ];

  if (loading) return <LoadingState rows={5} />;
  if (listError) return <ErrorState message={listError} onRetry={fetchStudents} />;
  if (!students.length) {
    return <EmptyState title={t('students.no_students')} description={t('students.search_placeholder')} />;
  }

  return (
    <div className="space-y-3">
      <DataTable
        columns={columns}
        rows={students}
        caption={t('students.title')}
        renderCard={(student) => (
          <Card padding="sm" className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <StudentAvatar student={student} canReadPhotos={canReadPhotos} />
                <div className="min-w-0">
                  <p className="truncate font-semibold text-neutral-900">{student.full_name}</p>
                  <p className="font-mono tabular-nums text-sm text-neutral-600">{student.registration_number}</p>
                </div>
              </div>
              <StatusBadge status={student.status} />
              {student.dob_is_estimated && <StatusBadge status="warning" label={t('students.dob_estimated_badge')} />}
            </div>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <dt className="text-neutral-600">{t('students.level')}</dt>
                <dd className="font-medium text-neutral-900">{student.level_code || '—'}</dd>
              </div>
              <div>
                <dt className="text-neutral-600">{t('students.session')}</dt>
                <dd className="font-medium text-neutral-900">{student.session_name || '—'}</dd>
              </div>
            </dl>
            {showActions && renderActions(student)}
          </Card>
        )}
      />
      <Pagination page={page} limit={pageSize} total={total} onPageChange={setPage} />
      <StatusDialog
        open={Boolean(statusTarget)}
        nextStatus={statusTarget?.status === 'active' ? 'inactive' : 'active'}
        onCancel={() => setStatusTarget(null)}
        onConfirm={() => { handleToggleStatus(statusTarget, reason); setStatusTarget(null); }}
      />
    </div>
  );
}
