/**
 * Pure Ethiopian billing-month helpers (no database, no dependencies).
 * Dates are Gregorian ISO strings (YYYY-MM-DD); months are { year, month }
 * in the Ethiopian calendar (month 1-13).
 */

const pad = (value, size = 2) => String(value).padStart(size, '0');

const isValidIsoDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(2000, 0, 1));
  date.setUTCFullYear(year, month - 1, day);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
};

const assertIsoDate = (value) => {
  if (!isValidIsoDate(value)) throw new RangeError(`Invalid Gregorian date: ${value}`);
};

const assertMonth = (month) => {
  if (!month || !Number.isInteger(month.year) || !Number.isInteger(month.month) ||
      month.year < 1 || month.month < 1 || month.month > 13) {
    throw new RangeError(`Invalid Ethiopian month: ${JSON.stringify(month)}`);
  }
};

const isEthiopianLeapYear = (year) => Number.isInteger(year) && year > 0 && year % 4 === 3;

const addUtcDays = (year, month, day, count) => {
  const date = new Date(Date.UTC(2000, 0, 1));
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCDate(date.getUTCDate() + count);
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
};

const toIso = ({ year, month, day }) => `${pad(year, 4)}-${pad(month)}-${pad(day)}`;

/** Ethiopian date -> Gregorian ISO. 1 Meskerem is Sept 11, or 12 after a leap year. */
const ethiopianToGregorian = (year, month, day) => {
  if (![year, month, day].every(Number.isInteger) || year < 1 || month < 1 || month > 13 || day < 1) {
    throw new RangeError('Invalid Ethiopian date');
  }
  const maxDay = month === 13 ? (isEthiopianLeapYear(year) ? 6 : 5) : 30;
  if (day > maxDay) throw new RangeError('Invalid Ethiopian date');
  const startDay = isEthiopianLeapYear(year - 1) ? 12 : 11;
  return toIso(addUtcDays(year + 7, 9, startDay, (month - 1) * 30 + (day - 1)));
};

/** Gregorian ISO -> { year, month, day } in the Ethiopian calendar. */
const gregorianToEthiopian = (isoDate) => {
  assertIsoDate(isoDate);
  const [year, month, day] = isoDate.split('-').map(Number);
  const target = new Date(Date.UTC(2000, 0, 1));
  target.setUTCFullYear(year, month - 1, day);

  for (let candidate = year - 8; candidate <= year - 7; candidate += 1) {
    if (candidate < 1) continue;
    const startDay = isEthiopianLeapYear(candidate - 1) ? 12 : 11;
    const start = new Date(Date.UTC(2000, 0, 1));
    start.setUTCFullYear(candidate + 7, 8, startDay);
    const elapsed = Math.floor((target.getTime() - start.getTime()) / 86400000);
    const daysInYear = isEthiopianLeapYear(candidate) ? 366 : 365;
    if (elapsed >= 0 && elapsed < daysInYear) {
      return { year: candidate, month: Math.floor(elapsed / 30) + 1, day: (elapsed % 30) + 1 };
    }
  }
  throw new RangeError(`Gregorian date is outside a convertible Ethiopian year: ${isoDate}`);
};

/** Number of days in an Ethiopian month (Pagume has 5 or 6). */
const daysInEthiopianMonth = (year, month) => {
  assertMonth({ year, month });
  if (month <= 12) return 30;
  return isEthiopianLeapYear(year) ? 6 : 5;
};

/** Gregorian start and end dates of an Ethiopian month. */
const ethiopianMonthRange = (year, month) => ({
  start: ethiopianToGregorian(year, month, 1),
  end: ethiopianToGregorian(year, month, daysInEthiopianMonth(year, month)),
});

/** The Ethiopian month that contains a Gregorian date. */
const monthContaining = (isoDate) => {
  const { year, month } = gregorianToEthiopian(isoDate);
  return { year, month };
};

const nextMonth = (month) => {
  assertMonth(month);
  return month.month === 13
    ? { year: month.year + 1, month: 1 }
    : { year: month.year, month: month.month + 1 };
};

const previousMonth = (month) => {
  assertMonth(month);
  return month.month === 1
    ? { year: month.year - 1, month: 13 }
    : { year: month.year, month: month.month - 1 };
};

/** -1, 0 or 1 comparing two Ethiopian months chronologically. */
const compareMonths = (a, b) => {
  assertMonth(a);
  assertMonth(b);
  if (a.year !== b.year) return a.year < b.year ? -1 : 1;
  if (a.month !== b.month) return a.month < b.month ? -1 : 1;
  return 0;
};

/** Inclusive list from `from` to `to` (throws when `from` is after `to`). */
const listMonths = (from, to) => {
  assertMonth(from);
  assertMonth(to);
  if (compareMonths(from, to) > 0) throw new RangeError('The from month must not be after the to month');
  const months = [];
  let current = { ...from };
  while (compareMonths(current, to) <= 0) {
    months.push({ ...current });
    current = nextMonth(current);
  }
  return months;
};

/** Billable under the current assumption: months 1-12 (Pagume is not billed). */
const isBillable = (month) => {
  assertMonth(month);
  return month.month >= 1 && month.month <= 12;
};

/** Today's Gregorian date in the Africa/Addis_Ababa timezone (UTC+3, no DST). */
const todayInAddis = (date = new Date()) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new TypeError('todayInAddis expects a valid Date');
  }
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Addis_Ababa',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}`;
};

module.exports = {
  isEthiopianLeapYear,
  ethiopianToGregorian,
  gregorianToEthiopian,
  daysInEthiopianMonth,
  ethiopianMonthRange,
  monthContaining,
  nextMonth,
  previousMonth,
  compareMonths,
  listMonths,
  isBillable,
  todayInAddis,
};
