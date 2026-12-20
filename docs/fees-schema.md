# Fees Schema Proposal

**Version:** 0.1 · Proposal only. SQL lives in `database/proposed/fees_foundation.sql`; it was applied twice to a disposable database (`test_fees_schema`) to check syntax and foreign keys and is **never** run against `kjm_system`.

## Inventory: where fees tables are defined
| Table | Used by | Defined in |
| :-- | :-- | :-- |
| `payments` | 14 server files | `schema.sql` |
| `payment_months` | 4 | `schema.sql` |
| `fee_plans` | 5 | `schema.sql` |
| `free_student_requests` | 7 | `schema.sql` |
| `monthly_fee_obligations` | 4 | review/draft SQL only |
| `payment_monthly_obligations` | 4 | review/draft SQL only |
| `payment_reversals` | 3 | draft SQL only (now also in the review) |
| `payment_idempotency_keys` | 3 | draft SQL only |
| `session_fee_plans` | 4 | review SQL only |
| `session_aliases` | 4 | review SQL only |
| `student_session_changes` | 6 | review SQL only |
| `student_credits`, `student_credit_usage`, `student_credit_ledger` | 3-4 | review SQL only (credit tables; excluded by policy) |
| `billing_months` | request field only (`billing_months` array) | nowhere - proposed here |

`schema.sql` today has only the first four, which is why the Fees page cannot work on a database built from `schema.sql`.

## Tables in the proposal (one line each)
- `billing_months` - one row per Ethiopian month (1-12) of an academic year, with Gregorian start/end, `is_billable` and `break_reason`; unique `(academic_year_id, ec_month)`.
- `session_fee_plans` - versioned fee per session and effective date.
- `monthly_fee_obligations` - one obligation per student per billing month, with the fee snapshot and expected amount.
- `payment_monthly_obligations` - allocation of a payment to an obligation (the "paid" amount).
- `payment_reversals` - durable reversal event; the payment is never deleted.
- `payment_idempotency_keys` - permanent duplicate-submission protection.
- `student_session_changes` - scheduled session changes with fee snapshots.
- `free_student_requests` (altered) - adds `start_billing_month_id`, `end_billing_month_id`, `decision_reason`.

The immutability trigger on the payment financial core is kept from the review SQL.

## Rules that constraints cannot enforce (service checks)
- A billing month cannot be made non-billable while a non-reversed allocation exists (`SELECT ... FOR UPDATE` before update).
- A fee change applies from the first month with no allocation (compare obligations to allocations per student).
- A retroactive free start month must have no allocation.
- Overpayment/underpayment: the payment must equal the outstanding amount.
- A month's balance is never negative (sum of non-reversed allocations, capped at the expected amount).
- Free end month must be after the start month and cannot precede a paid month.

## Edge cases
- **Registration in Pagume:** Pagume has no row, so the first due month is the next Meskerem (in the next academic year if the current one ends at Nehase).
- **Registration inside a break month:** no obligation for that month; the first due month is the next billable month.
- **Academic year with no billable months:** no obligations, outstanding total 0, empty state.
- **Two break months:** each row is flagged independently; ranges skip both.
- **Payment during Pagume:** the payment date is Gregorian and unaffected; it can only be allocated to existing obligations (no Pagume obligation is created).

## Contradictions with `docs/fees-policy.md`
- Policy v0.2 counts months from the registration month; the proposal needs a decided rule for Pagume registrations (see edge cases).
- Policy requires a fee change from the first unpaid month, but the obligation stores a fee snapshot per month; the service must recompute future obligations.
- Policy had no Ramadan break rule until v0.3 (now added).

## Unsure
- The mapping of a straddling Gregorian month to one EC month.
- Whether a payment in Pagume should be held as an advance or only settle existing dues.
