import React from 'react';
import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Select from './Select';
import { cn } from './cn';

/**
 * Language selector. i18n.js updates `<html lang>` and `dir` on change, so
 * Arabic flips the whole document to RTL.
 *
 * @param {object} props
 * @param {boolean} [props.showIcon=true]
 * @param {string} [props.className]
 */
export default function LanguageSwitch({ showIcon = true, className }) {
  const { t, i18n } = useTranslation();
  const current = (i18n.language || 'en').split('-')[0];

  return (
    <div className={cn('flex min-w-0 items-center gap-1', className)}>
      {showIcon && <Globe aria-hidden="true" className="h-4 w-4 shrink-0 text-neutral-500" />}
      <Select
        aria-label={t('languages.switch_label')}
        value={current}
        onChange={(event) => i18n.changeLanguage(event.target.value)}
        className="min-w-0"
      >
        <option value="en">{t('languages.en')}</option>
        <option value="om">{t('languages.om')}</option>
        <option value="ar">{t('languages.ar')}</option>
      </Select>
    </div>
  );
}
