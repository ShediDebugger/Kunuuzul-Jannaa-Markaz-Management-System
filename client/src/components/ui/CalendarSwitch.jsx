import React from 'react';
import { CalendarDays } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSettings } from '../../context/SettingsContext';
import { CALENDAR_TYPES } from '../../utils/calendar';
import Select from './Select';
import { cn } from './cn';

/**
 * Display-calendar selector (Ethiopian, Hijri, Gregorian). Dates stay stored
 * in Gregorian; only the display changes.
 *
 * @param {object} props
 * @param {boolean} [props.showIcon=true]
 * @param {string} [props.className]
 */
export default function CalendarSwitch({ showIcon = true, className }) {
  const { t } = useTranslation();
  const { calendar, setCalendar } = useSettings();

  return (
    <div className={cn('flex min-w-0 items-center gap-1', className)}>
      {showIcon && <CalendarDays aria-hidden="true" className="h-4 w-4 shrink-0 text-neutral-500" />}
      <Select
        aria-label={t('calendar.switch_label')}
        value={calendar}
        onChange={(event) => setCalendar(event.target.value)}
        className="min-w-0"
      >
        <option value={CALENDAR_TYPES.ETHIOPIAN}>{t('calendar.ethiopian')}</option>
        <option value={CALENDAR_TYPES.HIJRI}>{t('calendar.hijri')}</option>
        <option value={CALENDAR_TYPES.GREGORIAN}>{t('calendar.gregorian')}</option>
      </Select>
    </div>
  );
}
