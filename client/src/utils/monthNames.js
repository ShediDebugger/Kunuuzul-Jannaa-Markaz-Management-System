import en from '../locales/en.json' with { type: 'json' };
import om from '../locales/om.json' with { type: 'json' };
import ar from '../locales/ar.json' with { type: 'json' };

const resources = { en, om, ar };

/**
 * Ethiopian month names from the locale files (the single source of truth).
 * The Afaan Oromo names are confirmed by the Markaz (Meskerem to Pagume).
 * Only the Pagume spelling remains to be checked with them.
 *
 * @param {'en'|'om'|'ar'} locale
 * @returns {string[]} 13 month names
 */
export const getEthiopianMonthNames = (locale = 'en') =>
  resources[locale]?.calendar?.ethiopian_months || resources.en.calendar.ethiopian_months;

/**
 * Hijri month names in the user's language, from ICU (`islamic-umalqura`).
 * A fixed Hijri year is used only to ask ICU for the names; no date conversion
 * depends on it.
 *
 * @param {'en'|'om'|'ar'} locale
 * @returns {string[]} 12 month names
 */
export const getHijriMonthNames = (locale = 'en') => {
  const tag = locale === 'ar' ? 'ar-SA-u-ca-islamic-umalqura' : 'en-US-u-ca-islamic-umalqura';
  const formatter = new Intl.DateTimeFormat(tag, { month: 'long', timeZone: 'UTC' });
  const names = [];
  for (let time = Date.UTC(2025, 0, 1); time < Date.UTC(2026, 0, 1); time += 86400000) {
    const name = formatter.format(new Date(time));
    if (!names.includes(name)) names.push(name);
  }
  return names.slice(0, 12);
};

/** Gregorian month names in the user's language, from ICU. */
export const getGregorianMonthNames = (locale = 'en') => {
  const tag = locale === 'ar' ? 'ar-EG' : locale === 'om' ? 'om-ET' : 'en-GB';
  const formatter = new Intl.DateTimeFormat(tag, { month: 'long', timeZone: 'UTC' });
  return Array.from({ length: 12 }, (_, index) =>
    formatter.format(new Date(Date.UTC(2025, index, 15)))
  );
};
