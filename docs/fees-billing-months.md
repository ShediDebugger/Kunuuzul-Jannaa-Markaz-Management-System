# Billing Months in the Ethiopian Calendar

**Version:** 0.1 · Design only. No runnable migration was created.

## Requirement

Fee months are **Ethiopian months** (policy v0.2). The system must store a billing month, sort and compare months, find the month containing a date, handle Ethiopian leap years and Pagume, and bound months by the student's registration and the academic year. "Today" is computed in `Africa/Addis_Ababa`.

## Options compared

| | (a) `VARCHAR(7)` EC `YYYY-MM` | (b) `ec_year` + `ec_month` + `start_date` | (c) `billing_months` reference table |
| :-- | :-- | :-- | :-- |
| Uniqueness | easy: `UNIQUE` on the string | needs `UNIQUE(ec_year, ec_month)` | natural key `UNIQUE(ec_year, ec_month)`, stable `id` for FKs |
| Sorting | lexicographic = chronological (fixed width) | numeric `ORDER BY ec_year, ec_month` | join to order, or order by the key columns |
| Which month contains a date | pure helper conversion | pure helper conversion; `start_date` may drift from the key | range query `start_date <= ? AND end_date >= ?` |
| Leap years / Pagume | handled by the helper, nothing stored | same | same, but dates are materialized once |
| Registration month / academic-year bounds | compare strings | compare columns | join the table |
| Storage cost | 7 bytes, no join | 8-9 bytes + a date | extra table + join everywhere |
| Migration from the current `CHAR(7)` Gregorian field | same type and width | alters type and adds columns | drops the month string for an FK id |

## Recommendation: (a) EC `YYYY-MM`

- It keeps the existing `CHAR(7)` column shape, so the change is a value conversion plus a `CHECK`, not a type rewrite.
- Fixed-width `YYYY-MM` sorts and range-compares correctly in SQL and in JS.
- Dates, leap years and Pagume are derived by the tested pure helper (`server/src/utils/billingMonths.js`), so there is no duplicated date data to drift.
- The reference table (c) is the right later step if reporting needs FK integrity; it can be added on top of (a) without changing stored values.

## Columns and tables that would change

| Location | Today | Change |
| :-- | :-- | :-- |
| `monthly_fee_obligations.billing_month` | `CHAR(7)` Gregorian | values become EC `YYYY-MM`; add `CHECK` |
| `payment_monthly_obligations.billing_month_snapshot` | `CHAR(7)` Gregorian | same |
| `payment_months.month_number` (+ `academic_year_id`) | `INT` 1-12 within an academic year | replace with EC `YYYY-MM` or deprecate after backfill |
| `payments.billing_period` | `VARCHAR(255)` comma-separated Gregorian `YYYY-MM` | EC `YYYY-MM` list |
| `free_student_requests.effective_from/effective_to` (proposed in the review SQL) | `DATE` | store EC months (`CHAR(7)`) for the free start/end |
| `session_fee_plans.valid_from/valid_to` | `DATE` | may stay Gregorian dates; resolve the plan per month |
| `student_session_changes.effective_date` | `DATE` | stays Gregorian; derive its EC month |
| `payments.payment_date`, `students.registration_date`, `academic_years.start_date/end_date` | `DATE` | stay Gregorian; converted for month logic |

`monthly_fee_obligations.billing_month` and `payment_monthly_obligations.billing_month_snapshot` are the critical ones; everything else can be derived.

## Migration impact

1. Backfill needs a mapping from each stored Gregorian month to one EC month. **A Gregorian month can straddle two EC months** (e.g. September 11), so the rule must be decided (proposal: the EC month containing the 1st day of the Gregorian month). This is an open question.
2. Existing obligations/allocations must be converted in one transaction with a reconciliation report; a wrong mapping misstates money.
3. The `CHECK` constraint can only be added after the backfill.
4. Legacy `payment_months.month_number` rows need the academic year's start date to map to EC months.

### Draft SQL (document only, never executed)

```sql
-- 1. After deciding the mapping rule, convert values:
UPDATE monthly_fee_obligations o
JOIN (
  SELECT '2026-09' AS gregorian_month, '2019-01' AS ec_month UNION ALL
  SELECT '2026-10', '2019-02'
  -- ... one row per Gregorian month, generated from the mapping rule
) m ON o.billing_month = m.gregorian_month
SET o.billing_month = m.ec_month;

-- 2. Only after the backfill and a reconciliation report:
ALTER TABLE monthly_fee_obligations
  ADD CONSTRAINT chk_obligation_ec_month CHECK (billing_month REGEXP '^[0-9]{4}-(0[1-9]|1[0-3])$');
```

## Data check

`database/schema.sql` contains only structure, and `database/seed.sql` contains only fake sample data (e.g. "Bilal Jamal", "Sumayya Jamal", `+251911…` phones, `admin123` test users). No real student data is present.

## Open questions

- How a straddling Gregorian month maps to an EC month (see above).
- Pagume billing and the academic-year first/last billed month are still `[CONFIRM with the Markaz]`.
