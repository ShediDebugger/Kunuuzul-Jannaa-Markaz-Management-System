import React from 'react';
import { useTranslation } from 'react-i18next';
import { Clock, Search, UserCheck } from 'lucide-react';
import FormField from '../../components/ui/FormField';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import { cn } from '../../components/ui/cn';
import { useStudentsPage } from './StudentsPageContext';

/**
 * Registry tabs and the search/level/session/status filters.
 * Values are kept in the URL by the container.
 */
export default function StudentFilters() {
  const { t } = useTranslation();
  const {
    activeTab, setActiveTab, counts,
    search, setSearch, levelFilter, setLevelFilter,
    sessionFilter, setSessionFilter, statusFilter, setStatusFilter,
    levels, sessions, handleSearchSubmit,
  } = useStudentsPage();

  const tabClass = (active) => cn(
    'inline-flex min-h-tap items-center gap-2 whitespace-nowrap rounded-control border px-3 text-sm font-semibold transition-colors',
    active
      ? 'border-neutral-200 bg-white text-neutral-900 shadow-card'
      : 'border-transparent text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
  );

  return (
    <div className="rounded-card border border-neutral-200 bg-white shadow-card">
      <div className="flex items-center gap-2 overflow-x-auto border-b border-neutral-200 bg-neutral-50 px-4 pb-3 pt-4 text-sm max-lg:sticky max-lg:top-0 max-lg:z-20 max-lg:bg-neutral-50/95 max-lg:backdrop-blur">
        <button
          type="button"
          onClick={() => setActiveTab('registered')}
          className={tabClass(activeTab === 'registered')}
        >
          <UserCheck className="h-4 w-4" aria-hidden="true" />
          <span>{t('students.registered_students')}</span>
          <span className="rounded-pill bg-neutral-100 px-1.5 py-0.5 text-xs font-bold tabular-nums text-neutral-700">
            {counts.registered}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('pending')}
          className={tabClass(activeTab === 'pending')}
        >
          <Clock className="h-4 w-4" aria-hidden="true" />
          <span>{t('students.waiting_approval')}</span>
          <span
            className={cn(
              'rounded-pill px-1.5 py-0.5 text-xs font-bold',
              counts.pending > 0 ? 'bg-warning-soft text-warning-strong' : 'bg-neutral-100 text-neutral-700'
            )}
          >
            {counts.pending}
          </span>
        </button>
      </div>

      <form
        onSubmit={handleSearchSubmit}
        className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="space-y-1.5">
          <label htmlFor="student-search" className="block text-sm font-semibold text-neutral-800">
            {t('students.search_students')}
          </label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 start-3 my-auto h-4 w-4 text-neutral-600"
            />
            <Input
              id="student-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('students.search_placeholder')}
              className="ps-9"
            />
          </div>
        </div>

        <FormField id="student-level-filter" label={t('students.filter_level')}>
          <Select value={levelFilter} onChange={(event) => setLevelFilter(event.target.value)}>
            <option value="">{t('students.all_levels')}</option>
            {levels.map((level) => (
              <option key={level.id} value={level.id}>
                {level.code} ({level.name})
              </option>
            ))}
          </Select>
        </FormField>

        <FormField id="student-session-filter" label={t('students.filter_session')}>
          <Select value={sessionFilter} onChange={(event) => setSessionFilter(event.target.value)}>
            <option value="">{t('students.all_sessions')}</option>
            {sessions.map((session) => (
              <option key={session.id} value={session.id}>{session.name}</option>
            ))}
          </Select>
        </FormField>

        {activeTab === 'registered' && (
          <FormField id="student-status-filter" label={t('students.filter_status')}>
            <Select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="">{t('students.all_statuses')}</option>
              <option value="active">{t('common.active')}</option>
              <option value="inactive">{t('common.inactive')}</option>
            </Select>
          </FormField>
        )}
      </form>
    </div>
  );
}
