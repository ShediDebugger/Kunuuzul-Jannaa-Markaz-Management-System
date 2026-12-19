import React, { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  GraduationCap,
  Layers,
  CalendarCheck,
  CreditCard,
  BookOpen,
  Award,
  TrendingUp,
  HeartHandshake,
  BarChart3,
  Settings,
  FileSpreadsheet,
  ScrollText,
  HardDrive,
  Compass,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { cn } from './ui/cn';

/**
 * Authenticated navigation.
 * Desktop: fixed rail. Phone/tablet: slide-in drawer with a backdrop.
 *
 * @param {object} props
 * @param {boolean} props.isOpen drawer state (ignored from lg up)
 * @param {() => void} props.onClose
 */
export default function Sidebar({ isOpen, onClose }) {
  const { t } = useTranslation();
  const { user } = useAuth();

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!user) return null;

  const menuItems = [
    { to: '/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard, roles: ['admin', 'reception', 'teacher', 'cashier', 'parent', 'student', 'supporter'] },
    { to: '/portal', label: t('nav.portal'), icon: Compass, roles: ['parent', 'student'] },
    { to: '/students', label: t('nav.students'), icon: GraduationCap, roles: ['admin', 'reception', 'teacher'] },
    { to: '/guardians', label: t('nav.guardians'), icon: Users, roles: ['admin', 'reception'] },
    { to: '/classes', label: t('nav.classes'), icon: Layers, roles: ['admin', 'reception'] },
    { to: '/teachers', label: t('nav.teachers'), icon: UserCheck, roles: ['admin'] },
    { to: '/attendance', label: t('nav.attendance'), icon: CalendarCheck, roles: ['admin', 'teacher', 'parent', 'student'] },
    { to: '/fees', label: t('nav.fees'), icon: CreditCard, roles: ['admin', 'cashier', 'parent', 'reception'] },
    { to: '/quran-progress', label: t('nav.quran_progress'), icon: BookOpen, roles: ['admin', 'teacher', 'parent', 'student'] },
    { to: '/grades', label: t('nav.grades'), icon: Award, roles: ['admin', 'teacher', 'parent', 'student'] },
    { to: '/promotions', label: t('nav.promotions'), icon: TrendingUp, roles: ['admin'] },
    { to: '/supporters', label: t('nav.supporters'), icon: HeartHandshake, roles: ['admin', 'supporter'] },
    { to: '/reports', label: t('nav.reports'), icon: BarChart3, roles: ['admin'] },
    { to: '/users', label: t('nav.users'), icon: Users, roles: ['admin'] },
    { to: '/settings', label: t('nav.settings'), icon: Settings, roles: ['admin'] },
    { to: '/migration', label: t('nav.migration'), icon: FileSpreadsheet, roles: ['admin'] },
    { to: '/audit-logs', label: t('nav.audit_logs'), icon: ScrollText, roles: ['admin'] },
    { to: '/backup', label: t('nav.backup'), icon: HardDrive, roles: ['admin'] },
  ];

  const filteredItems = menuItems.filter((item) => item.roles.includes(user.role));

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-neutral-900/50 lg:hidden"
        />
      )}

      <aside
        aria-label={t('nav.main_menu')}
        className={cn(
          'fixed inset-y-0 start-0 z-50 flex w-72 flex-col border-e border-neutral-200 bg-white transition-transform duration-200 ease-in-out',
          'lg:translate-x-0 lg:transition-none',
          isOpen ? 'translate-x-0' : '-translate-x-full rtl:translate-x-full'
        )}
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3 lg:hidden">
          <span className="text-sm font-bold text-brand-900">{t('app.name')}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('nav.close_menu')}
            className="inline-flex min-h-tap min-w-tap items-center justify-center rounded-control text-neutral-500 hover:bg-neutral-100"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {filteredItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-tap items-center gap-3 rounded-control px-3 text-base font-medium transition-colors',
                    isActive
                      ? 'bg-brand-50 font-semibold text-brand-900'
                      : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      aria-hidden="true"
                      className={cn('h-5 w-5 shrink-0', isActive ? 'text-brand-800' : 'text-neutral-500')}
                    />
                    <span className="truncate">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-neutral-200 p-3 text-center text-sm text-neutral-500">
          {t('app.version')} • {t('app.name')}
        </div>
      </aside>
    </>
  );
}
