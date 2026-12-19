import { ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/**
 * Small reusable "no access" state for screens that received a 403.
 * It is purely presentational; the backend always enforces the permission.
 */
export default function NoAccess() {
  const { t } = useTranslation();

  return (
    <div
      role="alert"
      className="bg-white border border-amber-200 rounded-2xl p-6 text-center space-y-2"
    >
      <ShieldAlert className="w-8 h-8 text-amber-600 mx-auto" />
      <h2 className="text-base font-bold text-neutral-900">{t('common.no_access_title')}</h2>
      <p className="text-xs text-neutral-600 max-w-md mx-auto">
        {t('common.no_access_message')}
      </p>
    </div>
  );
}
