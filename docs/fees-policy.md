# Fees Policy

**Version:** 0.3 · **Status:** answered by the Markaz on December 20, 2026 · **Scope:** student monthly fees, balances and free status.

## 1. Policy (plain language)

1. **Due months.** "Today" and "current month" are computed in the **Africa/Addis_Ababa** timezone.  A month is due in full from its 1st day. Count the months from the later of the student's registration month and the academic-year start, up to and including the current month. Future months are not due.
2. **Amount.** The fee plan that applies to the student's session in that month.
3. **Fee changes.** A changed fee (new plan or session change) applies from the first month that has no payment allocated. Months that already have a payment keep the old fee.
4. **Paid.** The sum of non-reversed allocations for that month. A month's balance is never negative (overpayment is rejected).
5. **No credits and no refunds in version 1.** (Decided by the Markaz.) If a refund is ever needed, the admin handles it outside the system and records an audit note.
6. **Free students.** Reception requests, with a reason. The admin approves or rejects, with a reason. At approval the admin chooses the month it starts from (default: first full month on or after approval). A start month before the approval month (retroactive) is allowed at the admin's choice, but only for months with no payment allocated. The admin may end a free status with a reason, from the next full month.
7. **Inactive students.** No dues accrue for months that start after deactivation. Earlier dues stay visible.
8. **Outstanding total (dashboard).** The sum of balances for active, non-free students over the due months, shown "as of today". Students with a pending free request are shown separately as pending and are not added to the total.

> **Decided:** fee months are **Ethiopian months**.
>
> **Decided (v0.3):** (a) Pagume (month 13) is not billed; (b) the academic year defines the first and last billed Ethiopian month - nothing is hard-coded; (c) the admin may mark a month non-billable (e.g. Ramadan) with a reason, but only when no non-reversed payment allocation exists for it.

Tests 114 and 115 describe retired credit behavior and will be replaced in their own step.

## 2. Gap analysis (read-only, current code)

| # | Rule | What the code does now (file · function) | Verdict |
| :-: | :-- | :-- | :-- |
| 1 | Due months | `feeService.getUnpaidList`: materializes obligations when `billing_month >= current month` (`canMaterializeObligations`), so a **future** month can be materialized; counts from the month start (`getBillingMonthBounds`). No registration-month or academic-year start range. | **Differs** |
| 2 | Amount from session plan | `feeService` session plan lookup: `session_fee_plans WHERE session_id = ? AND valid_from <= month AND (valid_to IS NULL OR valid_to >= month) ORDER BY valid_from DESC`; effective session via `effectiveSessionService.resolveEffectiveSession`. | **Matches** (mechanism exists; needs the migration) |
| 3 | Fee change from first unpaid month | `scheduleStudentSessionChange` / `getNextMonthEffectiveDate`: changes start the **next month**, regardless of whether that month already has an allocation. Fee versions apply by `valid_from` date, not by payment allocation. | **Differs** |
| 4 | Paid = non-reversed allocations, no negative balance | `payment_monthly_obligations` joined to `payments WHERE is_reversed = 0`; overpayment rejected (`OVERPAYMENT`, `isValidPaymentAmount` / `validatePaymentAgainstObligation`). | **Matches** |
| 5 | No credits/refunds v1 | Credit subsystem exists: `applyStudentCredit`, `correctStudentCredit`, `reverseStudentCreditApplication`, `student_credits`, `student_credit_usage`, credit ledger. Refund: none. | **Differs** (more than policy) - retired in a later step |
| 6 | Free students (start month, end, decision reason) | `free_student_requests` (real schema) stores only `reason`, `status`, `approved_by`, `decision_date`. `decideFreeStudentRequest` sets `status`, `approved_by`, `decision_date` only. No start month, no end, no admin decision reason. The review SQL proposes `free_type`, `effective_from`, `effective_to` (not applied). | **Differs** |
| 7 | Inactive students keep earlier dues | Unpaid list filters `s.status = 'active'`; inactive students disappear entirely. | **Differs** |
| 8 | Outstanding total on dashboard | `reportService.getDashboardReport` returns `outstanding_balance: null` and `outstanding_status: 'calculation_pending_business_decision'`. | **Differs** (not implemented) |

### Specific findings

- **Month storage/comparison:** Gregorian `YYYY-MM` strings - `monthly_fee_obligations.billing_month CHAR(7)` and `payment_monthly_obligations.billing_month_snapshot CHAR(7)` (review SQL); legacy `payment_months(academic_year_id, month_number INT)` is the old path. `getBillingMonthBounds` splits `YYYY-MM` and uses the Gregorian month length. So the code assumes **Gregorian** months - the open question above is still unanswered.
- **Why `calculation_pending_business_decision`:** no outstanding-balance query was approved; the service deliberately returns `null` rather than a guessed number (see `docs/OPEN_QUESTIONS.md`).
- **Effective session/plan:** the session of a given month comes from the latest `student_session_changes.effective_date <= month` (`resolveEffectiveSession`), and the plan from its validity window. Rule 3 wants the plan switch at the first unpaid month instead - these can disagree when a month is already paid.
- **Allocation tracking:** yes. `payment_monthly_obligations(payment_id, obligation_id, amount_allocated, billing_month_snapshot)` plus `payments.is_reversed` lets rules 3 and 6 ask "does this month have a non-reversed allocation?".
- **Credit tests 114/115** (`server/test/sessionChangeCredit.test.js`): #114 "credit application is atomic, cashless, and permanently idempotent" asserts that applying credit reduces `remaining_amount`, updates the obligation's `credit_applied_amount`, and replays idempotently; #115 "concurrent credit requests cannot consume the same balance twice" asserts exactly one of two concurrent requests succeeds. They conflict with **rule 5** (no credits in v1). They are not edited or deleted here.
- **Blocked credit-ledger migration** (`database/fees_database_readiness_review.sql`): it creates the obligation/allocation/session-change/reversal/idempotency tables **and** the credit tables/ledger. The policy makes the **credit** part unnecessary for v1; the obligation/allocation/reversal/idempotency part stays necessary for rules 1-4 and 7-8.

## 3. Implementation plan (no code)

| # | Step | Schema change | Changes behavior | Risk |
| :-: | :-- | :-: | :-: | :-- |
| 1 | Get the Markaz answer: Ethiopian or Gregorian fee months, and confirm "no credits/refunds" | No | No | High if wrong - every balance depends on it |
| 2 | Apply only the non-credit migration tables (session plans, obligations, allocations, session changes, reversals, idempotency) on a disposable DB; keep credit tables unapplied | **Yes** | No | High (money tables) |
| 3 | Backfill obligations/allocations from legacy payments in a review script and reconcile totals | **Yes** (data) | No | High - must reconcile to the last cent |
| 4 | Fix the due-month range (registration month / academic-year start → current month, no future months) | No | **Yes** | High |
| 5 | Test fee-plan-per-month resolution (validity window) against known months | No | No | Medium |
| 6 | Add a read-only per-month balance report (non-reversed allocations, never negative) before showing it anywhere | No | No | Medium |
| 7 | Free status: add start month, end month and admin decision reason; update the two endpoints | **Yes** | **Yes** | Medium-high |
| 8 | Keep inactive students' earlier dues visible (remove the active-only filter from dues, not from daily lists) | No | **Yes** | Medium |
| 9 | Dashboard outstanding total as of today, pending-free shown separately | No | **Yes** (dashboard) | Medium |
| 10 | Decide the credit subsystem's fate (keep gated or retire for v1); only then touch tests 114/115 | Maybe | **Yes** | High - needs the Markaz decision |

Steps 1-3 come first because every later step reads the obligation/allocation tables. Steps marked with a schema change need the migration approval described in `FEES_DATABASE_MIGRATION_REVIEW.md`.

## 4. Where the code and the policy cannot both hold

- Rule 1 vs the current `billing_month >= current` materialization (future months).
- Rule 3 vs next-month session changes and date-based plan validity.
- Rule 5 vs the existing credit subsystem and tests 114/115.
- Rule 6 vs the current free-request table (no start, end or decision reason).
- Rule 7 vs the active-only unpaid list.
- Rule 8 vs `outstanding_balance: null`.
- The month question (Ethiopian or Gregorian) is unresolved and affects every rule.
