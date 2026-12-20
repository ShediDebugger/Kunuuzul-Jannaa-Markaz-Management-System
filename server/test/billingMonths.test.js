const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const bm = require('../src/utils/billingMonths');

/*
 * References for every expected value:
 * - ICU/CLDR ethiopic calendar via Intl.DateTimeFormat('en-u-ca-ethiopic')
 *   (an independent implementation, not this code).
 * - Wikipedia "Ethiopian calendar": leap year every four years; Pagume 5/6;
 *   New Year on 11 September, or 12 September after a leap year.
 * - IANA tz database: Africa/Addis_Ababa is UTC+3 with no DST.
 * - client/src/utils/calendar.js is cross-checked only because the task asks for it.
 */

const icu = (iso) => {
  const formatter = new Intl.DateTimeFormat('en-u-ca-ethiopic', {
    year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'UTC',
  });
  const parts = formatter.formatToParts(new Date(`${iso}T12:00:00Z`));
  return Object.fromEntries(
    parts.filter((p) => ['year', 'month', 'day'].includes(p.type)).map((p) => [p.type, Number(p.value)])
  );
};

test('Ethiopian New Year on September 11 and 12 (reference: ICU + Wikipedia)', () => {
  assert.deepEqual(bm.gregorianToEthiopian('2026-09-11'), { year: 2019, month: 1, day: 1 });
  assert.deepEqual(bm.gregorianToEthiopian('2027-09-12'), { year: 2020, month: 1, day: 1 });
  assert.deepEqual(bm.gregorianToEthiopian('2027-09-11'), { year: 2019, month: 13, day: 6 });
  // Wrong input is rejected, not silently shifted.
  assert.throws(() => bm.gregorianToEthiopian('2026-02-30'), RangeError);
});

test('Pagume has 6 days in leap years and 5 otherwise (reference: Wikipedia + ICU)', () => {
  assert.equal(bm.isEthiopianLeapYear(2019), true);
  assert.equal(bm.isEthiopianLeapYear(2018), false);
  assert.equal(bm.daysInEthiopianMonth(2019, 13), 6);
  assert.equal(bm.daysInEthiopianMonth(2018, 13), 5);
  assert.deepEqual(bm.ethiopianMonthRange(2019, 13), { start: '2027-09-06', end: '2027-09-11' });
  assert.deepEqual(bm.ethiopianMonthRange(2018, 13), { start: '2026-09-06', end: '2026-09-10' });
  assert.deepEqual(bm.ethiopianMonthRange(2019, 1), { start: '2026-09-11', end: '2026-10-10' });
  // Wrong input: Pagume 6 does not exist in a non-leap year.
  assert.throws(() => bm.ethiopianToGregorian(2018, 13, 6), RangeError);
  assert.throws(() => bm.ethiopianMonthRange(2019, 14), RangeError);
});

test('every day 2018-2028 round-trips and matches ICU', () => {
  let days = 0;
  for (let year = 2018; year <= 2028; year += 1) {
    for (let month = 1; month <= 12; month += 1) {
      const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
      for (let day = 1; day <= last; day += 1) {
        const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const ethiopian = bm.gregorianToEthiopian(iso);
        assert.deepEqual(ethiopian, icu(iso), iso);
        assert.equal(
          bm.ethiopianToGregorian(ethiopian.year, ethiopian.month, ethiopian.day),
          iso,
          iso
        );
        days += 1;
      }
    }
  }
  assert.equal(days, 4018);
});

test('helper agrees with client/src/utils/calendar.js for every day 2018-2028', async () => {
  const clientUrl = pathToFileURL(
    path.resolve(__dirname, '../../client/src/utils/calendar.js')
  ).href;
  const client = await import(clientUrl);
  for (let year = 2018; year <= 2028; year += 1) {
    for (let month = 1; month <= 12; month += 1) {
      const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
      for (let day = 1; day <= last; day += 1) {
        const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        assert.deepEqual(bm.gregorianToEthiopian(iso), client.gregorianToEthiopian(iso), iso);
      }
    }
  }
});

test('month navigation, ordering and listing', () => {
  assert.deepEqual(bm.nextMonth({ year: 2019, month: 13 }), { year: 2020, month: 1 });
  assert.deepEqual(bm.previousMonth({ year: 2020, month: 1 }), { year: 2019, month: 13 });
  assert.equal(bm.compareMonths({ year: 2019, month: 12 }, { year: 2020, month: 1 }), -1);
  assert.equal(bm.compareMonths({ year: 2020, month: 1 }, { year: 2020, month: 1 }), 0);
  assert.equal(bm.listMonths({ year: 2019, month: 12 }, { year: 2020, month: 2 }).length, 4); // 12, 13, 1, 2
  assert.deepEqual(bm.monthContaining('2027-09-11'), { year: 2019, month: 13 });
  // Wrong input
  assert.throws(() => bm.listMonths({ year: 2020, month: 1 }, { year: 2019, month: 1 }), RangeError);
  assert.throws(() => bm.nextMonth({ year: 2019, month: 14 }), RangeError);
});

test('Pagume is not billable under the current assumption', () => {
  assert.equal(bm.isBillable({ year: 2019, month: 1 }), true);
  assert.equal(bm.isBillable({ year: 2019, month: 12 }), true);
  assert.equal(bm.isBillable({ year: 2019, month: 13 }), false);
  assert.throws(() => bm.isBillable({ year: 2019, month: 0 }), RangeError);
});

test('todayInAddis uses UTC+3 (reference: IANA Africa/Addis_Ababa)', () => {
  assert.equal(bm.todayInAddis(new Date('2026-12-20T20:30:00Z')), '2026-12-20');
  assert.equal(bm.todayInAddis(new Date('2026-12-20T21:30:00Z')), '2026-12-21');
  assert.throws(() => bm.todayInAddis('not-a-date'), TypeError);
});
