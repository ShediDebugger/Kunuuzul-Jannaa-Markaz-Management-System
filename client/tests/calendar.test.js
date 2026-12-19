import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  ageFromDate,
  CALENDAR_TYPES,
  estimateBirthDateFromAge,
  ethiopianToGregorian,
  formatDate,
  getTodayGregorian,
  gregorianToEthiopian,
  hijriToGregorian,
  hijriDaysInMonth,
  isEthiopianDateValid,
  isEthiopianLeapYear,
  isGregorianDateValid,
  parseEthiopianDateInput,
  parseHijriDateInput,
} from '../src/utils/calendar.js';
import { getEthiopianMonthNames } from '../src/utils/monthNames.js';

/*
 * References used for the expected values (never taken from the code under test):
 *  - ICU/CLDR calendar data via Node's Intl.DateTimeFormat with
 *    `en-u-ca-ethiopic` and `en-u-ca-islamic-umalqura`. ICU is an independent
 *    implementation of the calendars; the module under test uses its own
 *    arithmetic for the Ethiopian conversion.
 *  - Wikipedia, "Ethiopian calendar" (en.wikipedia.org/wiki/Ethiopian_calendar):
 *    leap year every four years without exception; 12 months of 30 days plus
 *    Pagume of 5 days (6 in a leap year); New Year on 11 September, or 12
 *    September in the year preceding a Gregorian leap year; 1 Meskerem 2000 EC
 *    was 11 September 2007 (Ethiopian millennium).
 *  - Proleptic Gregorian leap-year rule (divisible by 4, except centuries not
 *    divisible by 400) for February 29 and century boundaries.
 */

const icuParts = (iso, calendar) => {
  const formatter = new Intl.DateTimeFormat(`en-u-ca-${calendar}`, {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    timeZone: 'UTC',
  });
  const parts = formatter.formatToParts(new Date(`${iso}T12:00:00Z`));
  return Object.fromEntries(
    parts
      .filter((part) => ['year', 'month', 'day'].includes(part.type))
      .map((part) => [part.type, Number(part.value)])
  );
};

test('Oromo Ethiopian month names: exactly 13, in the confirmed Markaz order', () => {
  assert.deepEqual(getEthiopianMonthNames('om'), [
    'Fulbaana',
    'Onkoloolessa',
    'Sadaasa',
    'Muddee',
    'Amajjii',
    'Guraandhala',
    'Bitootessa',
    'Ebla',
    'Caamsaa',
    'Waxabajjii',
    'Adoolessa',
    'Hagayya',
    'Qaaqmee',
  ]);
  assert.equal(getEthiopianMonthNames('om').length, 13);
});

test('Gregorian validation: leap days and year boundaries (reference: Gregorian rule)', () => {
  assert.equal(isGregorianDateValid('2024-02-29'), true);
  assert.equal(isGregorianDateValid('2023-02-29'), false);
  assert.equal(isGregorianDateValid('2000-02-29'), true);
  assert.equal(isGregorianDateValid('1900-02-29'), false);
  assert.equal(isGregorianDateValid('2025-12-31'), true);
  assert.equal(isGregorianDateValid('2025-00-10'), false);
  assert.equal(isGregorianDateValid('2025-13-01'), false);
  assert.equal(isGregorianDateValid('2025-04-31'), false);
  assert.equal(isGregorianDateValid('25-04-01'), false);
});

test('Ethiopian leap years and Pagume length (reference: Wikipedia leap-year section)', () => {
  assert.equal(isEthiopianLeapYear(2015), true);
  assert.equal(isEthiopianLeapYear(2019), true);
  assert.equal(isEthiopianLeapYear(2018), false);
  assert.equal(isEthiopianLeapYear(2020), false);
  assert.equal(isEthiopianDateValid(2015, 13, 6), true);
  assert.equal(isEthiopianDateValid(2018, 13, 6), false);
  assert.equal(isEthiopianDateValid(2018, 13, 5), true);
  assert.equal(isEthiopianDateValid(2015, 13, 7), false);
});

test('1 Meskerem in several years, including 11 and 12 September (reference: ICU + Wikipedia)', () => {
  const cases = [
    // The Wikipedia millennium photo caption says 11 September 2007, but ICU
    // places Pagume 6, 1999 EC there; 1 Meskerem 2000 is 12 September 2007.
    ['2007-09-12', { year: 2000, month: 1, day: 1 }], // ICU
    ['2026-09-11', { year: 2019, month: 1, day: 1 }], // ICU + Wikipedia rule
    ['2025-09-11', { year: 2018, month: 1, day: 1 }], // ICU
    ['2023-09-12', { year: 2016, month: 1, day: 1 }], // ICU: year after Pagume 6
    ['2027-09-12', { year: 2020, month: 1, day: 1 }], // ICU
  ];
  for (const [iso, expected] of cases) {
    assert.deepEqual(gregorianToEthiopian(iso), expected, iso);
    assert.deepEqual(icuParts(iso, 'ethiopic'), expected, `ICU disagrees for ${iso}`);
    assert.equal(ethiopianToGregorian(expected.year, expected.month, expected.day), iso);
  }
});

test('Pagume 5, Pagume 6 and the following New Year (reference: ICU + Wikipedia)', () => {
  // 2019 EC is a leap year: Pagume has six days, 1 Meskerem 2020 follows.
  assert.equal(ethiopianToGregorian(2019, 13, 5), '2027-09-10');
  assert.equal(ethiopianToGregorian(2019, 13, 6), '2027-09-11');
  assert.equal(ethiopianToGregorian(2020, 1, 1), '2027-09-12');
  assert.deepEqual(gregorianToEthiopian('2027-09-11'), { year: 2019, month: 13, day: 6 });
  assert.deepEqual(gregorianToEthiopian('2027-09-12'), { year: 2020, month: 1, day: 1 });

  // 2015 EC leap: Pagume 6 is 2023-09-11, then 1 Meskerem 2016.
  assert.equal(ethiopianToGregorian(2015, 13, 6), '2023-09-11');
  assert.equal(ethiopianToGregorian(2016, 1, 1), '2023-09-12');

  // Non-leap 2018 EC: Pagume 6 does not exist.
  assert.throws(() => ethiopianToGregorian(2018, 13, 6), RangeError);
});

test('Gregorian -> Ethiopian -> Gregorian round trip for every day 2018-2028', () => {
  let checked = 0;
  for (let year = 2018; year <= 2028; year += 1) {
    for (let month = 1; month <= 12; month += 1) {
      const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
      for (let day = 1; day <= days; day += 1) {
        const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const ethiopian = gregorianToEthiopian(iso);
        assert.deepEqual(ethiopian, icuParts(iso, 'ethiopic'), `ICU mismatch for ${iso}`);
        assert.equal(
          ethiopianToGregorian(ethiopian.year, ethiopian.month, ethiopian.day),
          iso,
          `round trip mismatch for ${iso}`
        );
        checked += 1;
      }
    }
  }
  assert.equal(checked, 4018);
});

test('Ethiopian -> Gregorian -> Ethiopian round trip for every valid day 2015-2025', () => {
  let checked = 0;
  for (let year = 2015; year <= 2025; year += 1) {
    for (let month = 1; month <= 13; month += 1) {
      const maxDay = month === 13 ? (isEthiopianLeapYear(year) ? 6 : 5) : 30;
      for (let day = 1; day <= maxDay; day += 1) {
        const iso = ethiopianToGregorian(year, month, day);
        assert.deepEqual(icuParts(iso, 'ethiopic'), { year, month, day }, `ICU mismatch for ${year}-${month}-${day}`);
        assert.deepEqual(gregorianToEthiopian(iso), { year, month, day });
        checked += 1;
      }
    }
  }
  assert.equal(checked > 3900, true);
});

test('parseEthiopianDateInput accepts flexible input and rejects impossible dates', () => {
  assert.equal(parseEthiopianDateInput('2019-1-1'), '2026-09-11');
  assert.equal(parseEthiopianDateInput('2019-13-6'), '2027-09-11');
  assert.equal(parseEthiopianDateInput('2018-13-6'), null);
  assert.equal(parseEthiopianDateInput('2019-13-7'), null);
  assert.equal(parseEthiopianDateInput('nonsense'), null);
});

test('Hijri formatting at Ramadan boundaries (reference: Intl islamic-umalqura)', () => {
  // Start and end of Ramadan in three consecutive Hijri years.
  const cases = [
    ['2024-03-11', '1445-9-1'],
    ['2024-04-09', '1445-9-30'],
    ['2025-03-01', '1446-9-1'],
    ['2026-02-18', '1447-9-1'],
    ['2026-03-19', '1447-9-30'],
  ];
  for (const [iso, expected] of cases) {
    const [year, month, day] = expected.split('-').map(Number);
    assert.deepEqual(icuParts(iso, 'islamic-umalqura'), { year, month, day }, iso);
    assert.match(formatDate(iso, CALENDAR_TYPES.HIJRI, 'en'), new RegExp(String(year)));
  }

  // One-day variance: on 2025-03-30 Umm al-Qura says 1 Shawwal 1446 while the
  // tabular islamic-civil variant says 30 Ramadan 1446. The app deliberately
  // uses islamic-umalqura; this test documents the difference rather than
  // asserting one variant is universally correct.
  const umalqura = icuParts('2025-03-30', 'islamic-umalqura');
  const civil = icuParts('2025-03-30', 'islamic-civil');
  assert.deepEqual(umalqura, { year: 1446, month: 10, day: 1 });
  assert.deepEqual(civil, { year: 1446, month: 9, day: 30 });
});

test('every Hijri month has a valid day count and invalid days show a validation message', () => {
  for (let year = 1440; year <= 1450; year += 1) {
    for (let month = 1; month <= 12; month += 1) {
      const count = hijriDaysInMonth(year, month);
      assert.ok(count === 29 || count === 30, `${year}-${month} returned ${count}`);
      assert.ok(hijriToGregorian(year, month, count), `${year}-${month}-${count} should exist`);
      assert.throws(() => hijriToGregorian(year, month, count + 1), RangeError);
      assert.equal(parseHijriDateInput(`${year}-${month}-${count + 1}`), null);
    }
  }

  // The UI surfaces a clear translated message instead of silently skipping.
  for (const locale of ['en', 'om', 'ar']) {
    const messages = JSON.parse(fs.readFileSync(
      new URL(`../src/locales/${locale}.json`, import.meta.url), 'utf8'
    ));
    assert.equal(typeof messages.date_picker.invalid_date, 'string', locale);
  }
});

test('Hijri -> Gregorian round trip and impossible dates (reference: Intl islamic-umalqura)', () => {
  const cases = [
    [1445, 9, 1, '2024-03-11'],
    [1445, 9, 30, '2024-04-09'],
    [1446, 9, 1, '2025-03-01'],
    [1447, 9, 1, '2026-02-18'],
    [1447, 9, 30, '2026-03-19'],
  ];
  for (const [year, month, day, expected] of cases) {
    assert.equal(hijriToGregorian(year, month, day), expected);
    assert.deepEqual(icuParts(expected, 'islamic-umalqura'), { year, month, day });
    assert.equal(parseHijriDateInput(`${year}-${month}-${day}`), expected);
  }
  // 1446 Ramadan had 29 days in Umm al-Qura; 30 Ramadan 1446 is impossible.
  assert.throws(() => hijriToGregorian(1446, 9, 30), RangeError);
  assert.equal(parseHijriDateInput('1446-9-30'), null);
  assert.throws(() => hijriToGregorian(1447, 13, 1), RangeError);
});

test('ageFromDate and age-based estimate (reference: Gregorian arithmetic)', () => {
  const asOf = new Date('2026-12-20T12:00:00Z');
  assert.equal(ageFromDate('2014-05-12', asOf), 12);
  assert.equal(ageFromDate('2014-12-20', asOf), 12);
  assert.equal(ageFromDate('2014-12-21', asOf), 11);
  assert.equal(ageFromDate('not-a-date', asOf), null);
  assert.equal(estimateBirthDateFromAge(12, asOf), '2014-12-20');
  assert.equal(estimateBirthDateFromAge(121, asOf), null);
  assert.equal(ageFromDate(estimateBirthDateFromAge(12, asOf), asOf), 12);
});

test('formatDate renders all three calendars and falls back on bad input', () => {
  assert.match(formatDate('2026-09-11', CALENDAR_TYPES.GREGORIAN, 'en'), /Sep/);
  assert.match(formatDate('2026-09-11', CALENDAR_TYPES.ETHIOPIAN, 'en'), /Meskerem/);
  assert.match(formatDate('2026-09-11', CALENDAR_TYPES.ETHIOPIAN, 'ar'), /مسكرم/);
  assert.match(formatDate('2026-09-11', CALENDAR_TYPES.HIJRI, 'en'), /1448/);
  assert.equal(formatDate('', CALENDAR_TYPES.GREGORIAN, 'en'), '');
  assert.equal(formatDate('not-a-date', CALENDAR_TYPES.GREGORIAN, 'en'), '');
});

test('getTodayGregorian always returns a valid Gregorian date string', () => {
  assert.equal(isGregorianDateValid(getTodayGregorian()), true);
});
