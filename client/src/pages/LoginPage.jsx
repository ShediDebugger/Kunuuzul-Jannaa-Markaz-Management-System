import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertCircle, BookOpen, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { canAccessRoute, getLandingRoute } from '../config/roleNavigation';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import FormField from '../components/ui/FormField';
import Input from '../components/ui/Input';
import CalendarSwitch from '../components/ui/CalendarSwitch';
import LanguageSwitch from '../components/ui/LanguageSwitch';

export default function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const loggedUser = await login(username, password);
      const redirect = new URLSearchParams(location.search).get('redirect');
      const safeRedirect = redirect && redirect.startsWith('/') && !redirect.startsWith('//')
        && canAccessRoute(loggedUser.role, redirect)
        ? redirect
        : getLandingRoute(loggedUser.role);
      navigate(safeRedirect, { replace: true });
    } catch (err) {
      setError(err.message || t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-neutral-50">
      <div className="flex min-h-screen w-full flex-col lg:w-1/2">
        <div className="flex flex-wrap items-center justify-end gap-2 p-4">
          <CalendarSwitch />
          <LanguageSwitch />
        </div>

        <main className="flex flex-1 items-center justify-center px-4 pb-12">
          <div className="w-full max-w-md space-y-6">
            <div className="text-center lg:hidden">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-800 text-white shadow-soft">
              <BookOpen aria-hidden="true" className="h-8 w-8" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-neutral-900">
              {t('app.name')}
            </h1>
            <p className="mt-1 text-sm text-neutral-600">{t('app.sub_title')}</p>
          </div>

          <Card padding="lg">
            <div className="mb-6 text-start">
              <h2 className="text-lg font-bold text-neutral-900">{t('auth.title')}</h2>
              <p className="text-sm text-neutral-600">{t('auth.subtitle')}</p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2 rounded-control border border-danger/30 bg-danger-soft p-3 text-sm text-danger-strong"
              >
                <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <FormField id="login-username" label={t('auth.username')} required>
                <Input
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={t('auth.username_placeholder')}
                  required
                />
              </FormField>

              <FormField id="login-password" label={t('auth.password')} required>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t('auth.password_placeholder')}
                    className="pe-12"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={t(showPassword ? 'auth.hide_password' : 'auth.show_password')}
                    className="absolute inset-y-0 end-0 flex min-h-tap min-w-tap items-center justify-center text-neutral-600 hover:text-neutral-800"
                  >
                    {showPassword ? (
                      <EyeOff aria-hidden="true" className="h-4 w-4" />
                    ) : (
                      <Eye aria-hidden="true" className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </FormField>

              <Button type="submit" loading={loading} className="w-full">
                {loading ? t('auth.logging_in') : t('auth.sign_in')}
              </Button>
            </form>
          </Card>
        </div>
      </main>
      </div>

      {/* Brand panel: desktop only, with the low-opacity geometric pattern */}
      <aside className="pattern-geometric hidden bg-brand-900 lg:flex lg:w-1/2 lg:flex-col lg:justify-between lg:p-10 lg:text-white">
        <div>
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10">
            <BookOpen aria-hidden="true" className="h-8 w-8" />
          </div>
          <h2 className="mt-6 text-3xl font-semibold tracking-tight">{t('app.name')}</h2>
          <p className="mt-3 max-w-sm text-base text-brand-100">{t('app.sub_title')}</p>
        </div>
        <p className="text-sm text-brand-200">{t('app.version')}</p>
      </aside>
    </div>
  );
}
