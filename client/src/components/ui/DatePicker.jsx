import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSettings } from '../../context/SettingsContext';
import Button from './Button';
import FormField from './FormField';
import Input from './Input';
import Select from './Select';
import { cn } from './cn';
import {
  CALENDAR_TYPES,
  ageFromDate,
  estimateBirthDateFromAge,
  gregorianToEthiopian,
  hijriDaysInMonth,
  hijriToGregorian,
  isEthiopianDateValid,
  isGregorianDateValid,
  parseEthiopianDateInput,
  parseHijriDateInput,
} from '../../utils/calendar';
import {
  getEthiopianMonthNames,
  getGregorianMonthNames,
  getHijriMonthNames,
} from '../../utils/monthNames';

/**
 * Calendar-aware date picker. Always stores and emits Gregorian YYYY-MM-DD.
 *
 * @param {object} props
 * @param {string} [props.value] Gregorian YYYY-MM-DD, or empty
 * @param {(value: string) => void} props.onChange receives Gregorian or ''
 * @param {React.ReactNode} props.label already translated
 * @param {React.ReactNode} [props.error] already translated
 * @param {boolean} [props.required]
 * @param {string} [props.min] Gregorian YYYY-MM-DD
 * @param {string} [props.max] Gregorian YYYY-MM-DD
 * @param {boolean} [props.disabled]
 * @param {(estimated: boolean) => void} [props.onEstimatedChange] called with true
 *   when an age-derived date is chosen and false when a real date is entered
 * @param {string} [props.id='date-picker']
 */
export default function DatePicker({
  value = '',
  onChange,
  label,
  error,
  required = false,
  min,
  max,
  disabled = false,
  onEstimatedChange,
  id = 'date-picker',
}) {
  const { t, i18n } = useTranslation();
  const { calendar } = useSettings();
  const locale = (i18n.resolvedLanguage || i18n.language || 'en').split('-')[0];
  const [parts, setParts] = useState({ year: '', month: '', day: '' });
  const [typed, setTyped] = useState('');
  const [showGrid, setShowGrid] = useState(false);
  const [showAge, setShowAge] = useState(false);
  const [age, setAge] = useState('');
  const [localError, setLocalError] = useState('');

  const monthNames = useMemo(() => {
    if (calendar === CALENDAR_TYPES.ETHIOPIAN) return getEthiopianMonthNames(locale);
    if (calendar === CALENDAR_TYPES.HIJRI) return getHijriMonthNames(locale);
    return getGregorianMonthNames(locale);
  }, [calendar, locale]);

  const toParts = (gregorian) => {
    if (!gregorian || !isGregorianDateValid(gregorian)) return { year: '', month: '', day: '' };
    if (calendar === CALENDAR_TYPES.ETHIOPIAN) return gregorianToEthiopian(gregorian);
    if (calendar === CALENDAR_TYPES.HIJRI) {
      const values = Object.fromEntries(
        new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
          year: 'numeric',
          month: 'numeric',
          day: 'numeric',
          timeZone: 'UTC',
        })
          .formatToParts(new Date(`${gregorian}T12:00:00Z`))
          .filter((part) => ['year', 'month', 'day'].includes(part.type))
          .map((part) => [part.type, Number(part.value)])
      );
      return values;
    }
    const [year, month, day] = gregorian.split('-').map(Number);
    return { year, month, day };
  };

  const fromParts = ({ year, month, day }) => {
    if (!year || !month || !day) return '';
    const y = Number(year);
    const m = Number(month);
    const d = Number(day);
    if (!y || !m || !d) return '';
    try {
      if (calendar === CALENDAR_TYPES.ETHIOPIAN) {
        if (!isEthiopianDateValid(y, m, d)) return null;
        return parseEthiopianDateInput(`${y}-${m}-${d}`);
      }
      if (calendar === CALENDAR_TYPES.HIJRI) return hijriToGregorian(y, m, d);
      const gregorian = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      return isGregorianDateValid(gregorian) ? gregorian : null;
    } catch {
      return null;
    }
  };

  useEffect(() => {
    const next = toParts(value);
    setParts(next);
    setTyped(next.year ? `${next.year}-${next.month}-${next.day}` : '');
    setLocalError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, calendar, locale]);

  const update = (gregorian) => {
    if (gregorian === null || gregorian === '') {
      setLocalError(t('date_picker.invalid_date'));
      return;
    }
    if (min && gregorian < min) {
      setLocalError(t('date_picker.before_min', { date: min }));
      return;
    }
    if (max && gregorian > max) {
      setLocalError(t('date_picker.after_max', { date: max }));
      return;
    }
    setLocalError('');
    onChange(gregorian);
    onEstimatedChange?.(false);
  };

  const changePart = (key, raw) => {
    const next = { ...parts, [key]: raw };
    setParts(next);
    setTyped(next.year ? `${next.year}-${next.month}-${next.day}` : '');
    const gregorian = fromParts(next);
    if (gregorian) update(gregorian);
  };

  const handleTyped = (raw) => {
    setTyped(raw);
    if (!raw) {
      setLocalError('');
      onChange('');
      onEstimatedChange?.(false);
      return;
    }
    const parsed = calendar === CALENDAR_TYPES.ETHIOPIAN
      ? parseEthiopianDateInput(raw)
      : calendar === CALENDAR_TYPES.HIJRI
        ? parseHijriDateInput(raw)
        : (isGregorianDateValid(raw) ? raw : null);
    if (parsed) {
      setParts(toParts(parsed));
      update(parsed);
    } else {
      setLocalError(t('date_picker.invalid_date'));
    }
  };

  const years = useMemo(() => {
    const current = Number(parts.year) || (calendar === CALENDAR_TYPES.ETHIOPIAN ? 2019 : calendar === CALENDAR_TYPES.HIJRI ? 1447 : new Date().getFullYear());
    return Array.from({ length: 121 }, (_, index) => current + 60 - index);
  }, [parts.year, calendar]);

  const daysInMonth = (year, month) => {
    if (calendar === CALENDAR_TYPES.ETHIOPIAN) {
      if (month === 13) return isEthiopianDateValid(year, 13, 6) ? 6 : 5;
      return 30;
    }
    if (calendar === CALENDAR_TYPES.HIJRI) return hijriDaysInMonth(year, month);
    return new Date(Date.UTC(year, month, 0)).getUTCDate();
  };

  const gridDays = parts.year && parts.month
    ? Array.from({ length: daysInMonth(Number(parts.year), Number(parts.month)) }, (_, index) => index + 1)
    : [];

  const handleAgeChange = (raw) => {
    setAge(raw);
    const estimated = estimateBirthDateFromAge(Number(raw));
    if (estimated) {
      onChange(estimated);
      onEstimatedChange?.(true);
      setLocalError('');
    }
  };

  const shownError = error || localError;

  return (
    <FormField id={id} label={label} error={shownError} required={required}>
      <div className="space-y-2">
        <div className="grid grid-cols-3 gap-2">
          <Select
            aria-label={t('date_picker.day')}
            value={parts.day}
            disabled={disabled}
            invalid={Boolean(shownError)}
            onChange={(event) => changePart('day', event.target.value)}
          >
            <option value="">{t('date_picker.day')}</option>
            {gridDays.map((day) => <option key={day} value={day}>{day}</option>)}
          </Select>
          <Select
            aria-label={t('date_picker.month')}
            value={parts.month}
            disabled={disabled}
            invalid={Boolean(shownError)}
            onChange={(event) => changePart('month', event.target.value)}
          >
            <option value="">{t('date_picker.month')}</option>
            {monthNames.map((name, index) => (
              <option key={name} value={index + 1}>{name}</option>
            ))}
          </Select>
          <Select
            aria-label={t('date_picker.year')}
            value={parts.year}
            disabled={disabled}
            invalid={Boolean(shownError)}
            onChange={(event) => changePart('year', event.target.value)}
          >
            <option value="">{t('date_picker.year')}</option>
            {years.map((year) => <option key={year} value={year}>{year}</option>)}
          </Select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Input
            aria-label={t('date_picker.typed_label', { calendar: t(`calendar.${calendar}`) })}
            value={typed}
            disabled={disabled}
            invalid={Boolean(shownError)}
            placeholder={t('date_picker.typed_placeholder')}
            onChange={(event) => handleTyped(event.target.value)}
            className="flex-1 font-mono tabular-nums"
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={disabled || !parts.year || !parts.month}
            aria-expanded={showGrid}
            aria-label={t('date_picker.open_grid')}
            onClick={() => setShowGrid((open) => !open)}
          >
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        {showGrid && gridDays.length > 0 && (
          <div className="rounded-control border border-neutral-500 bg-white p-2" role="group" aria-label={t('date_picker.open_grid')}>
            <div className="mb-2 flex items-center justify-between">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={t('date_picker.previous_month')}
                onClick={() => {
                  const month = Number(parts.month) - 1;
                  if (month >= 1) changePart('month', String(month));
                }}
              >
                <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Button>
              <span className="text-sm font-semibold text-neutral-800">
                {monthNames[Number(parts.month) - 1]} {parts.year}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={t('date_picker.next_month')}
                onClick={() => {
                  const month = Number(parts.month) + 1;
                  if (month <= monthNames.length) changePart('month', String(month));
                }}
              >
                <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Button>
            </div>
            <div className="grid grid-cols-7 gap-1">
              {gridDays.map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => changePart('day', String(day))}
                  aria-label={`${monthNames[Number(parts.month) - 1]} ${day}, ${parts.year}`}
                  className={cn(
                    'flex min-h-tap items-center justify-center rounded-control text-sm transition duration-150',
                    Number(parts.day) === day
                      ? 'bg-brand-700 font-bold text-white'
                      : 'text-neutral-800 hover:bg-brand-50'
                  )}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>
        )}

        {value && isGregorianDateValid(value) && (
          <p className="text-sm text-neutral-600">
            {t('date_picker.equivalent')}: <span className="font-mono tabular-nums">{value}</span>
          </p>
        )}

        <button
          type="button"
          disabled={disabled}
          onClick={() => setShowAge((open) => !open)}
          className="min-h-tap text-sm font-semibold text-brand-800 underline hover:text-brand-900"
        >
          {t('date_picker.only_age')}
        </button>
        {showAge && (
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="number"
              min="0"
              max="120"
              aria-label={t('date_picker.age_label')}
              placeholder={t('date_picker.age_placeholder')}
              value={age}
              disabled={disabled}
              onChange={(event) => handleAgeChange(event.target.value)}
              className="w-28 tabular-nums"
            />
            {value && (
              <span className="text-sm text-neutral-600">
                {t('date_picker.estimated_note')}
              </span>
            )}
          </div>
        )}

        {value && age && (
          <p className="text-sm text-warning-strong">
            {t('date_picker.estimated_badge')}
          </p>
        )}
      </div>
    </FormField>
  );
}

export { ageFromDate };
