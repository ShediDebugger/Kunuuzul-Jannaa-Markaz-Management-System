import React, { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Activity,
  AlertCircle,
  Award,
  BookOpenCheck,
  CalendarDays,
  CircleDollarSign,
  Clock3,
  GraduationCap,
  Layers3,
  RefreshCw,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { api } from '../services/api';
import { useAsync } from '../hooks/useAsync';
import { formatCurrency } from '../utils/currency';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  NoAccess,
  PageHeader,
  StatusBadge,
} from '../components/ui';

// Role access is decided by the backend: a 403 on the dashboard request
// renders NoAccess. No role list is duplicated here.
const EMPTY_DASHBOARD = {
  demographics: {},
  institution: {},
  finance: {},
  attendance: { days: [] },
  levels: [],
  sessions: [],
  quran: {},
  grades: {},
  recent_activities: [],
};

function localDateString(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

/**
 * Bordered surface with an icon and a title, used for every dashboard block.
 */
function Panel({ title, subtitle, icon: Icon, action, children }) {
  return (
    <Card as="section" className="min-w-0">
      <div className="mb-4 flex min-w-0 items-start gap-3">
        <span className="shrink-0 rounded-control bg-brand-50 p-2 text-brand-800">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1 text-start">
          <h2 className="text-base font-bold text-neutral-900">{title}</h2>
          {subtitle && <p className="mt-1 text-sm text-neutral-600">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}

/**
 * One of the four headline figures.
 */
function SummaryCard({ title, value, note, icon: Icon }) {
  return (
    <Card className="min-w-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 text-start">
          <p className="text-sm font-semibold text-neutral-600">{title}</p>
          <p className="mt-2 break-words text-2xl font-bold tracking-tight text-neutral-900">
            {value}
          </p>
        </div>
        <span
          aria-hidden="true"
          className="shrink-0 rounded-control bg-brand-50 p-2.5 text-brand-800"
        >
          <Icon className="h-5 w-5" />
        </span>
      </div>
      {note && (
        <p className="mt-3 border-t border-neutral-100 pt-3 text-sm text-neutral-600">{note}</p>
      )}
    </Card>
  );
}

const METRIC_TONES = {
  success: 'bg-success-soft text-success-strong',
  danger: 'bg-danger-soft text-danger-strong',
  warning: 'bg-warning-soft text-warning-strong',
  neutral: 'bg-neutral-100 text-neutral-700',
};

function Metric({ label, value, tone = 'neutral' }) {
  return (
    <div className={`min-w-0 rounded-control p-3 ${METRIC_TONES[tone]}`}>
      <p className="truncate text-sm">{label}</p>
      <p className="mt-1 text-lg font-bold">{value}</p>
    </div>
  );
}

export default function DashboardPage() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { formatDateWithPref, calendar } = useSettings();
  const locale = i18n.resolvedLanguage || i18n.language || 'en';
  const today = localDateString();

  const numberFormat = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const formatNumber = useCallback(
    (value) => {
      if (value === null || value === undefined || value === '') return '—';
      const number = Number(value);
      return Number.isFinite(number) ? numberFormat.format(number) : '—';
    },
    [numberFormat]
  );

  const fetchDashboard = useCallback(async () => {
    const response = await api.reports.getDashboard();
    if (!response?.success || !response.data) {
      throw new Error(response?.message || t('dashboard.invalid_response'));
    }
    return response.data;
  }, [t]);

  const { status, data, error, run } = useAsync(fetchDashboard, { immediate: true });

  const dashboard = data ? { ...EMPTY_DASHBOARD, ...data } : EMPTY_DASHBOARD;
  const demographics = dashboard.demographics || {};
  const finance = dashboard.finance || {};
  const institution = dashboard.institution || {};
  const levels = Array.isArray(dashboard.levels) ? dashboard.levels : [];
  const sessions = Array.isArray(dashboard.sessions) ? dashboard.sessions : [];
  const activities = Array.isArray(dashboard.recent_activities)
    ? dashboard.recent_activities.slice(0, 6)
    : [];
  const attendanceDays = Array.isArray(dashboard.attendance?.days)
    ? dashboard.attendance.days.slice(-7)
    : [];
  const attendanceTotal = Number(dashboard.attendance?.total_records) || 0;
  const attendanceRate = dashboard.attendance?.monthly_rate;
  const academicYear = dashboard.current_academic_year;
  const levelMax = Math.max(1, ...levels.map((item) => Number(item.student_count) || 0));

  const monthRange =
    finance.period_start && finance.period_end
      ? `${formatDateWithPref(finance.period_start)} – ${formatDateWithPref(finance.period_end)}`
      : t('dashboard.current_month');

  const hasAnyData =
    Number(demographics.total_students) > 0 ||
    levels.some((level) => Number(level.student_count) > 0) ||
    activities.length > 0 ||
    attendanceTotal > 0 ||
    Number(finance.monthly_income) > 0;

  const summaryCards = [
    {
      key: 'students',
      title: t('dashboard.total_students'),
      value: formatNumber(demographics.total_students),
      note: `${t('dashboard.boys')}: ${formatNumber(demographics.male_students)} · ${t('dashboard.girls')}: ${formatNumber(demographics.female_students)}`,
      icon: GraduationCap,
    },
    {
      key: 'teachers',
      title: t('dashboard.active_teachers'),
      value: formatNumber(dashboard.active_teachers),
      note: t('dashboard.active_teachers_note'),
      icon: Users,
    },
    {
      key: 'guardians',
      title: t('dashboard.guardians'),
      value: formatNumber(institution.total_guardians),
      note: t('dashboard.registered_guardians'),
      icon: Users,
    },
    {
      key: 'income',
      title: t('dashboard.income_month'),
      value: formatCurrency(finance.monthly_income, locale),
      note: `${formatNumber(finance.monthly_receipts)} · ${t('dashboard.payments_this_month')}`,
      icon: CircleDollarSign,
    },
  ];

  const renderBody = () => {
    if (status === 'loading' || status === 'idle') return <LoadingState rows={6} />;
    if (status === 'error') {
      if (error?.status === 403) return <NoAccess />;
      return (
        <ErrorState
          title={t('dashboard.load_error')}
          message={error?.message}
          onRetry={() => run().catch(() => {})}
        />
      );
    }
    if (!hasAnyData) {
      return <EmptyState title={t('common.no_data')} description={t('dashboard.institution_overview')} />;
    }

    return (
      <>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {summaryCards.map((card) => (
            <SummaryCard key={card.key} {...card} />
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Panel
            title={t('dashboard.attendance_title')}
            subtitle={t('dashboard.current_month')}
            icon={CalendarDays}
            action={
              attendanceTotal > 0 && attendanceRate !== null && attendanceRate !== undefined ? (
                <StatusBadge status="info" label={`${formatNumber(attendanceRate)}%`} />
              ) : null
            }
          >
            {attendanceTotal === 0 ? (
              <EmptyState title={t('dashboard.no_attendance')} />
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <Metric label={t('dashboard.present')} value={formatNumber(dashboard.attendance.present_count)} tone="success" />
                  <Metric label={t('dashboard.absent')} value={formatNumber(dashboard.attendance.absent_count)} tone="danger" />
                  <Metric label={t('dashboard.late')} value={formatNumber(dashboard.attendance.late_count)} tone="warning" />
                  <Metric label={t('dashboard.excused')} value={formatNumber(dashboard.attendance.excused_count)} tone="neutral" />
                </div>
                <div className="mt-4 space-y-3">
                  {attendanceDays.map((day) => {
                    const total = Number(day.total_records) || 0;
                    const date = String(day.date).slice(0, 10);
                    return (
                      <div key={date} className="grid grid-cols-[4.5rem_minmax(0,1fr)_2rem] items-center gap-3">
                        <span className="text-sm text-neutral-600">{formatDateWithPref(date)}</span>
                        <div
                          className="flex h-2.5 min-w-0 overflow-hidden rounded-pill bg-neutral-100"
                          role="img"
                          aria-label={`${formatDateWithPref(date)}: ${formatNumber(total)} ${t('dashboard.attendance_records')}`}
                        >
                          {[
                            ['present_count', 'bg-success'],
                            ['absent_count', 'bg-danger'],
                            ['late_count', 'bg-warning'],
                            ['excused_count', 'bg-neutral-400'],
                          ].map(([key, color]) => {
                            const width = total ? (Number(day[key]) / total) * 100 : 0;
                            return width ? (
                              <span key={key} className={color} style={{ width: `${width}%` }} />
                            ) : null;
                          })}
                        </div>
                        <span className="text-end text-sm font-semibold text-neutral-700">{formatNumber(total)}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-neutral-100 pt-3 text-sm text-neutral-600">
                  {[
                    ['present', 'bg-success'],
                    ['absent', 'bg-danger'],
                    ['late', 'bg-warning'],
                    ['excused', 'bg-neutral-400'],
                  ].map(([key, color]) => (
                    <span key={key} className="inline-flex items-center gap-1.5">
                      <span aria-hidden="true" className={`h-2 w-2 rounded-pill ${color}`} />
                      {t(`dashboard.${key}`)}
                    </span>
                  ))}
                </div>
              </>
            )}
          </Panel>

          <Panel
              title={t('dashboard.financial_title')}
              subtitle={monthRange}
              icon={CircleDollarSign}
            >
              <div className="rounded-control bg-brand-900 p-4 text-white">
                <p className="text-sm text-brand-100">{t('dashboard.monthly_income')}</p>
                <p className="mt-1 text-2xl font-bold">{formatCurrency(finance.monthly_income, locale)}</p>
                <p className="mt-2 text-sm text-brand-100">
                  {formatNumber(finance.monthly_receipts)} · {t('dashboard.payments_this_month')}
                </p>
              </div>
              <div className="mt-4 space-y-3">
                {[
                  ['cash', finance.cash_total],
                  ['e_birr', finance.e_birr_total],
                  ['cbe', finance.cbe_total],
                ].map(([method, total]) => (
                  <div
                    key={method}
                    className="flex items-center justify-between gap-3 border-b border-neutral-100 pb-2 text-base last:border-0"
                  >
                    <span className="text-neutral-600">{t(`dashboard.payment_methods.${method}`)}</span>
                    <span className="shrink-0 font-semibold text-neutral-900">{formatCurrency(total, locale)}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-sm leading-5 text-neutral-600">{t('dashboard.financial_note')}</p>
              <div className="mt-3 flex items-start gap-2 rounded-control border border-warning/30 bg-warning-soft p-3 text-sm text-warning-strong">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t('dashboard.unpaid_unavailable')}</span>
              </div>
            </Panel>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Panel
              title={t('dashboard.student_distribution')}
              subtitle={t('dashboard.active_students')}
              icon={GraduationCap}
            >
              {levels.length === 0 ? (
                <EmptyState title={t('dashboard.no_levels')} />
              ) : (
                <div className="space-y-4">
                  {levels.map((level) => {
                    const count = Number(level.student_count) || 0;
                    return (
                      <div key={level.id}>
                        <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                          <span className="min-w-0 truncate font-medium text-neutral-700">
                            {level.code} · {level.name}
                          </span>
                          <span className="shrink-0 font-semibold text-neutral-900">{formatNumber(count)}</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-pill bg-neutral-100">
                          <div
                            className="h-full rounded-pill bg-brand-600"
                            style={{ width: `${Math.min(100, (count / levelMax) * 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-4 border-t border-neutral-100 pt-4">
                <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-neutral-600">
                  {t('dashboard.session_distribution')}
                </h3>
                {sessions.length === 0 ? (
                  <EmptyState title={t('dashboard.no_sessions')} />
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {sessions.map((session) => (
                      <div
                        key={session.id}
                        className="flex items-center justify-between gap-3 rounded-control bg-neutral-100 px-3 py-2 text-sm"
                      >
                        <span className="truncate text-neutral-600">{session.name}</span>
                        <span className="shrink-0 font-semibold text-neutral-900">
                          {formatNumber(session.student_count)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Panel>
          </div>

          <div className="space-y-4">
            <Panel
              title={t('dashboard.grade_overview')}
              subtitle={t('dashboard.all_grade_records')}
              icon={Award}
            >
              {dashboard.availability?.grades === false ? (
                <EmptyState title={t('dashboard.grades_unavailable')} />
              ) : Number(dashboard.grades?.grade_records) === 0 ? (
                <EmptyState title={t('dashboard.no_grades')} />
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Metric label={t('dashboard.grade_records')} value={formatNumber(dashboard.grades?.grade_records)} />
                  <Metric label={t('dashboard.average_total_mark')} value={formatNumber(dashboard.grades?.average_total_mark)} />
                </div>
              )}
            </Panel>

            <Panel
              title={t('dashboard.quran_overview')}
              subtitle={t('dashboard.quran_entries')}
              icon={BookOpenCheck}
            >
              {dashboard.availability?.quran_progress === false ? (
                <EmptyState title={t('dashboard.quran_unavailable')} />
              ) : Number(dashboard.quran?.total_records) === 0 ? (
                <EmptyState title={t('dashboard.no_quran')} />
              ) : (
                <>
                  <div className="space-y-3">
                    {[
                      ['new_memorization', dashboard.quran?.new_memorization],
                      ['revision', dashboard.quran?.revision],
                      ['recitation', dashboard.quran?.recitation],
                    ].map(([type, count]) => (
                      <div key={type} className="flex items-center justify-between text-base">
                        <span className="text-neutral-600">{t(`dashboard.quran_types.${type}`)}</span>
                        <span className="font-semibold text-neutral-900">{formatNumber(count)}</span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 border-t border-neutral-100 pt-3 text-sm leading-5 text-neutral-600">
                    {t('dashboard.quran_records_note')}
                  </p>
                </>
              )}
            </Panel>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Panel title={t('dashboard.calendar_schedule')} subtitle={formatDateWithPref(today)} icon={CalendarDays}>
            {academicYear ? (
              <div className="rounded-control bg-brand-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-brand-800">{t('dashboard.academic_year')}</p>
                  <StatusBadge status="active" label={academicYear.name} />
                </div>
                <p className="mt-2 text-sm text-brand-800">
                  {formatDateWithPref(academicYear.start_date)} – {formatDateWithPref(academicYear.end_date)}
                </p>
              </div>
            ) : (
              <EmptyState title={t('dashboard.no_current_academic_year')} />
            )}
            <div className="mt-3 flex items-start gap-2 rounded-control border border-dashed border-neutral-300 p-3 text-sm text-neutral-600">
              <Clock3 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('dashboard.events_unavailable')}</span>
            </div>
          </Panel>

          <Panel
            title={t('dashboard.recent_activity')}
            subtitle={t('dashboard.audit_activity_note')}
            icon={Activity}
          >
            {activities.length === 0 ? (
              <EmptyState title={t('dashboard.no_activity')} />
            ) : (
              <div className="divide-y divide-neutral-100">
                {activities.map((activity) => (
                  <div key={activity.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0 text-start">
                      <p className="break-words text-sm font-semibold text-neutral-800">
                        {activity.action} · {activity.table_name}
                        {activity.record_id ? ` #${activity.record_id}` : ''}
                      </p>
                      <p className="mt-1 truncate text-sm text-neutral-600">
                        {activity.actor_name || t('dashboard.system_actor')}
                      </p>
                    </div>
                    <time className="shrink-0 text-sm text-neutral-600">
                      {activity.created_at ? formatDateWithPref(activity.created_at) : '—'}
                    </time>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Panel title={t('dashboard.notices')} icon={AlertCircle}>
            <EmptyState title={t('dashboard.notices_unavailable')} />
          </Panel>

          <Panel title={t('dashboard.institution_status')} icon={Layers3}>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Metric label={t('dashboard.total_sections')} value={formatNumber(institution.total_sections)} />
              <Metric label={t('dashboard.pending_free_requests')} value={formatNumber(finance.pending_free_count)} tone="warning" />
              <Metric label={t('dashboard.staff_accounts')} value={formatNumber(institution.active_staff_accounts)} />
            </div>
          </Panel>
        </div>
      </>
    );
  };

  return (
    <div className="min-w-0 space-y-6">
      <PageHeader
        title={`${t('dashboard.welcome')}, ${user?.full_name || ''}`}
        subtitle={t('dashboard.institution_overview')}
        actions={
          <>
            <span className="inline-flex items-center gap-1.5 rounded-pill border border-neutral-200 bg-white px-3 py-1.5 text-sm text-neutral-600">
              <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{formatDateWithPref(today)} · {t(`calendar.${calendar}`)}</span>
            </span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => run().catch(() => {})}
              loading={status === 'loading'}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              {t('dashboard.refresh')}
            </Button>
          </>
        }
      />

      {renderBody()}
    </div>
  );
}
