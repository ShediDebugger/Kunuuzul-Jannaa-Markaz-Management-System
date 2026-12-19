/**
 * Calendar Conversion & Formatting Utilities
 * Standard: Dates are stored once in Gregorian (YYYY-MM-DD).
 * Conversion happens only when displaying or reading a date based on user's calendar choice:
 * - 'gregorian'
 * - 'ethiopian'
 * - 'hijri'
 */

export const CALENDAR_TYPES = {
  GREGORIAN: 'gregorian',
  ETHIOPIAN: 'ethiopian',
  HIJRI: 'hijri',
};

const ETHIOPIAN_MONTHS = {
  en: ['Meskerem', 'Tikimt', 'Hidar', 'Tahsas', 'Tir', 'Yakatit', 'Magabit', 'Miyazya', 'Ginbot', 'Sene', 'Hamle', 'Nehase', 'Pagume'],
  om: ['Fuulbaana', 'Onkololeessa', 'Sadaasa', 'Muddee', 'Amajjii', 'Guraandhala', 'Bitootessa', 'Ebla', 'Caamsaa', 'Waxabajjii', 'Adooleessa', 'Hagayya', 'Qaammee'],
  ar: ['مسكرم', 'تقمت', 'هيدار', 'تاحساس', 'تير', 'يكاتيت', 'مغابيت', 'ميازيا', 'جنبوت', 'سيني', 'هملي', 'نحاسي', 'باجومي'],
};

const mod = (value, divisor) => ((value % divisor) + divisor) % divisor;

export const isGregorianDateValid = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  if (year < 1 || month < 1 || month > 12 || day < 1) return false;
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
};

export const isEthiopianLeapYear = (year) => Number.isInteger(year) && year > 0 && mod(year, 4) === 3;

export const isEthiopianDateValid = (year, month, day) => {
  if (![year, month, day].every(Number.isInteger) || year < 1 || month < 1 || month > 13 || day < 1) return false;
  if (month <= 12) return day <= 30;
  return day <= (isEthiopianLeapYear(year) ? 6 : 5);
};

const addUtcDays = (year, month, day, count) => {
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCDate(date.getUTCDate() + count);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
};

export const ethiopianToGregorian = (year, month, day) => {
  if (!isEthiopianDateValid(year, month, day)) throw new RangeError('Invalid Ethiopian date');
  const gregorianYear = year + 7;
  const startDay = isEthiopianLeapYear(year - 1) ? 12 : 11;
  const gregorian = addUtcDays(gregorianYear, 9, startDay, (month - 1) * 30 + (day - 1));
  return `${String(gregorian.year).padStart(4, '0')}-${String(gregorian.month).padStart(2, '0')}-${String(gregorian.day).padStart(2, '0')}`;
};

export const gregorianToEthiopian = (value) => {
  if (!isGregorianDateValid(value)) throw new RangeError('Invalid Gregorian date');
  const [year, month, day] = value.split('-').map(Number);
  const utcDate = Date.UTC(0, 0, 1);
  const date = new Date(utcDate);
  date.setUTCFullYear(year, month - 1, day);
  const normalizedUtcDate = date.getTime();

  for (let candidate = year - 8; candidate <= year - 7; candidate += 1) {
    if (candidate < 1) continue;
    const startDay = isEthiopianLeapYear(candidate - 1) ? 12 : 11;
    const startDate = new Date(0);
    startDate.setUTCHours(0, 0, 0, 0);
    startDate.setUTCFullYear(candidate + 7, 8, startDay);
    const elapsed = Math.floor((normalizedUtcDate - startDate.getTime()) / 86400000);
    const daysInYear = isEthiopianLeapYear(candidate) ? 366 : 365;
    if (elapsed >= 0 && elapsed < daysInYear) {
      const monthNumber = Math.floor(elapsed / 30) + 1;
      const dayNumber = mod(elapsed, 30) + 1;
      return { year: candidate, month: monthNumber, day: dayNumber };
    }
  }
  throw new RangeError('Gregorian date is outside a convertible Ethiopian calendar year');
};

export const parseEthiopianDateInput = (value) => {
  if (typeof value !== 'string' || !/^\d{1,4}-\d{1,2}-\d{1,2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  if (!isEthiopianDateValid(year, month, day)) return null;
  return ethiopianToGregorian(year, month, day);
};

/**
 * Format a standard ISO/Gregorian date string or Date object into the chosen calendar representation
 * @param {string|Date} dateInput - 'YYYY-MM-DD' or Date
 * @param {string} calendarType - 'gregorian' | 'ethiopian' | 'hijri'
 * @param {string} locale - 'en' | 'ar' | 'om'
 * @returns {string} Formatted date label
 */
export const formatDate = (dateInput, calendarType = 'gregorian', locale = 'en') => {
  if (!dateInput) return '';

  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return '';

  try {
    if (calendarType === CALENDAR_TYPES.ETHIOPIAN) {
      // Use Intl ethiopic calendar
      const ethiopicFormatter = new Intl.DateTimeFormat(`${locale === 'ar' ? 'ar' : 'en'}-u-ca-ethiopic`, {
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
      });
      const parts = ethiopicFormatter.formatToParts(date);
      const day = parts.find((p) => p.type === 'day')?.value || '';
      const monthIndex = parseInt(parts.find((p) => p.type === 'month')?.value || '1', 10) - 1;
      const year = parts.find((p) => p.type === 'year')?.value || '';

      const monthName =
        ETHIOPIAN_MONTHS[locale]?.[monthIndex] ||
        ETHIOPIAN_MONTHS.en[monthIndex] ||
        `Month ${monthIndex + 1}`;

      return `${day} ${monthName} ${year}`;
    }

    if (calendarType === CALENDAR_TYPES.HIJRI) {
      // Use Intl Islamic calendar
      const intlLocale = locale === 'ar' ? 'ar-SA-u-ca-islamic-umalqura' : 'en-US-u-ca-islamic-umalqura';
      const hijriFormatter = new Intl.DateTimeFormat(intlLocale, {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
      return hijriFormatter.format(date);
    }

    // Default: Gregorian
    const gregLocale = locale === 'ar' ? 'ar-EG' : 'en-GB';
    return new Intl.DateTimeFormat(gregLocale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch (err) {
    return date.toISOString().split('T')[0];
  }
};

/**
 * Get current date in standard Gregorian format (YYYY-MM-DD)
 */
export const getTodayGregorian = () => {
  return new Date().toISOString().split('T')[0];
};
