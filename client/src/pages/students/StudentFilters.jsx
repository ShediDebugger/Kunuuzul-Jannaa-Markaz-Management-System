import React from 'react';
import { useTranslation } from 'react-i18next';
import { Clock, Search, UserCheck } from 'lucide-react';
import { useStudentsPage } from './StudentsPageContext';

export default function StudentFilters() {
  const { t } = useTranslation();
  const {
    activeTab, setActiveTab, counts,
    search, setSearch, levelFilter, setLevelFilter,
    sessionFilter, setSessionFilter, statusFilter, setStatusFilter,
    levels, sessions, handleSearchSubmit,
  } = useStudentsPage();

  return (
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="flex items-center gap-2 px-4 pt-4 pb-3 border-b border-gray-200 text-xs sm:text-sm overflow-x-auto bg-gray-50/60">
          <button
            onClick={() => setActiveTab('registered')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg font-semibold transition whitespace-nowrap ${
              activeTab === 'registered'
                ? 'bg-white text-gray-900 border border-gray-200 shadow-sm'
                : 'text-gray-500 border border-transparent hover:text-gray-700 hover:bg-gray-100'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>{t('students.registered_students')}</span>
            <span className="px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-600 text-[10px] font-bold">
              {counts.registered}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('pending')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg font-semibold transition whitespace-nowrap ${
              activeTab === 'pending'
                ? 'bg-white text-amber-700 border border-gray-200 shadow-sm'
                : 'text-gray-500 border border-transparent hover:text-gray-700 hover:bg-gray-100'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{t('students.waiting_approval')}</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                counts.pending > 0 ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-600'
              }`}
            >
              {counts.pending}
            </span>
          </button>
        </div>

        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search */}
          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wide mb-1">
              {t('students.search_students')}
            </label>
            <form onSubmit={handleSearchSubmit} className="relative">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, lifetime ID, or guardian phone..."
                className="w-full ps-9 pe-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <Search className="w-4 h-4 absolute start-3 top-2.5 text-gray-400" />
            </form>
          </div>

          {/* Level Filter */}
          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wide mb-1">
              {t('students.filter_level')}
            </label>
            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
            >
              <option value="">All Levels</option>
              {levels.map((l) => (
                <option key={l.id} value={l.id}>{l.code} ({l.name})</option>
              ))}
            </select>
          </div>

          {/* Session Filter */}
          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wide mb-1">
              {t('students.filter_session')}
            </label>
            <select
              value={sessionFilter}
              onChange={(e) => setSessionFilter(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
            >
              <option value="">All Sessions</option>
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          {/* Status Filter (registered tab only) */}
          {activeTab === 'registered' && (
            <div>
              <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wide mb-1">
                {t('students.filter_status')}
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
              >
                <option value="">All Statuses</option>
                <option value="active">{t('common.active')}</option>
                <option value="inactive">{t('common.inactive')}</option>
              </select>
            </div>
          )}
        </div>
      </div>
  );
}
