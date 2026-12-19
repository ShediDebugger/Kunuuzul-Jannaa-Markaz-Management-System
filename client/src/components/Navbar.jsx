import React from 'react';
import { useTranslation } from 'react-i18next';
import { LogOut, Menu, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Button from './ui/Button';
import CalendarSwitch from './ui/CalendarSwitch';
import LanguageSwitch from './ui/LanguageSwitch';

/**
 * Top bar of the authenticated shell.
 *
 * @param {object} props
 * @param {() => void} props.onToggleSidebar opens the phone drawer
 */
export default function Navbar({ onToggleSidebar }) {
  const { t } = useTranslation();
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/95 backdrop-blur max-lg:static">
      <div className="flex min-h-tap items-center gap-2 px-3 py-1.5 sm:px-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggleSidebar}
          aria-label={t('nav.menu')}
          className="lg:hidden"
        >
          <Menu aria-hidden="true" className="h-5 w-5" />
        </Button>

        <div className="min-w-0 flex-1 text-start">
          <p className="truncate text-base font-bold text-brand-900">{t('app.name')}</p>
          <p className="hidden truncate text-sm text-neutral-600 sm:block">{t('app.sub_title')}</p>
        </div>

        <div className="hidden items-center gap-2 sm:flex">
          <CalendarSwitch />
          <LanguageSwitch />
        </div>

        {user && (
          <>
            <div className="hidden items-center gap-2 border-s border-neutral-200 ps-3 md:flex">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 items-center justify-center rounded-pill bg-brand-100 text-sm font-bold text-brand-800"
              >
                {user.full_name ? user.full_name.charAt(0) : <User className="h-4 w-4" />}
              </span>
              <div className="text-start">
                <p className="text-sm font-semibold leading-tight text-neutral-900">
                  {user.full_name}
                </p>
                <p className="text-sm text-brand-700">{t(`roles.${user.role}`)}</p>
              </div>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={logout}
              aria-label={t('auth.logout')}
              title={t('auth.logout')}
            >
              <LogOut aria-hidden="true" className="h-4 w-4 text-danger rtl:-scale-x-100" />
              <span className="hidden sm:inline">{t('auth.logout')}</span>
            </Button>
          </>
        )}
      </div>

      {/* Switches on phones, where the top row has no space */}
      <div className="flex flex-wrap items-center gap-2 border-t border-neutral-100 px-3 py-1.5 sm:hidden">
        <CalendarSwitch />
        <LanguageSwitch />
      </div>
    </header>
  );
}
