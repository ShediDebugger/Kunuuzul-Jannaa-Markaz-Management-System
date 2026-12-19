import React, { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getMenuItems } from '../config/roleNavigation';
import { cn } from './ui/cn';

/**
 * Authenticated navigation.
 * Desktop: fixed rail. Phone/tablet: slide-in drawer with a backdrop.
 * Menu entries come from config/roleNavigation.js.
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

  const menuItems = getMenuItems(user.role);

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
            className="inline-flex min-h-tap min-w-tap items-center justify-center rounded-control text-neutral-600 hover:bg-neutral-100"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {menuItems.map((item) => {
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
                      className={cn('h-5 w-5 shrink-0', isActive ? 'text-brand-800' : 'text-neutral-600')}
                    />
                    <span className="truncate">{t(item.labelKey)}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-neutral-200 p-3 text-center text-sm text-neutral-600">
          {t('app.version')} • {t('app.name')}
        </div>
      </aside>
    </>
  );
}
