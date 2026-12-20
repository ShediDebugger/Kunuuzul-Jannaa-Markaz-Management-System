# Open Questions — Kunuuzul Jannaa Markaz Management System

This file records unresolved requirements. These items must not be filled by assumptions.

## Resolved Documentation Gaps

- **Frontend Manual v0.2** is available in the repository at `docs/frontend_manual.md`.
- The Hijri calendar variant is confirmed as Umm al-Qura (`islamic-umalqura`), and the Afaan Oromo Ethiopian month names are confirmed (Pagume spelling still needs a native-speaker check).

## Academic Structure

- Exact meaning of “one shift” and whether it differs from morning, afternoon, all day, or boarding.
- Whether QH-07 exists and how it is represented.
- Academic year start month and the meaning of month 6.
- Meaning of extra Excel sheets: Eybif 03A, Ganama2, and 03 B.
- Guardian relationship options.
- Boarding and session combinations.

## Quran Progress

- Whether progress is measured in Juz, surah, pages, or lines.
- Whether the existing page-based implementation is authoritative.
- The `students.current_juz` field defaults to 1; do not aggregate it as verified progress until its initialization and update rules are confirmed.

## Grades

- Subjects to grade.
- Maximum marks for mid, assignment, quiz, test, and final components.
- Letter-grade thresholds.
- Pass mark.
- Whether parents and students may view grades and report cards.

## Fees and Free Students

- Can an approved free status be rejected after approval, withdrawn, renewed, or time-limited?
- What happens to pending free requests in the unpaid list?
- Fee-plan effective periods and overlap rules.
- How outstanding monthly balances are calculated across academic years and allocated payment months; no dashboard outstanding total should be treated as final until this is confirmed.

## Fees, Session Changes, and Credits (Final Review)

- **Downgrade-credit basis and issuance:** the formula `min(previous fee - new fee, cash paid - new fee)` would issue credit from cash that remains allocated to the same obligation. The same amount would then exist as both an over-allocation and a credit. Credit issuance is therefore blocked with `SESSION_CHANGE_CREDIT_ACCOUNTING_REVIEW` until an allocation-to-credit reclassification policy and ledger are approved.
- **Credit funding ledger:** the proposed append-only ledger records `fund_from_allocation`, `restore_allocation`, issuance, application, correction, and reversal movements. Approval is required for the ledger, source-allocation ordering when multiple payments funded one obligation, and whether existing credit headers become derived balances.
- **Credit target month:** application is restricted to the obligation created by the credit's own session change, in that change's effective month, and may be applied during that month (not only before the month begins). No other month, student, or obligation is eligible.
- **Credit usefulness conflict:** once excess cash is properly reclassified out of an obligation, that obligation is normally already covered by the remaining cash, so next-month-only credit cannot be applied to it. The owner must decide whether the excess is refunded, kept for a later approved month, or applied before the cash allocation.
- **Credit expiry:** no expiry is implemented; credits remain until used. A decision is required before adding one.
- **Credit reversal/correction:** Admin-only credit correction/reversal is an approved business decision, but implementation remains schema-dependent because the `student_credit_ledger` table does not exist. The operation is blocked until the migration is approved and executed. Original credit entries must remain immutable with compensating ledger entries.
- **Payment reversal versus credit:** reversal is blocked only when the payment underpins a session-change credit tied to an allocated obligation. Whether reversal must be blocked in broader credit scenarios is undecided.
- **Session-change source allocation:** after a downgrade, the original payment allocation remains on the obligation while a separate credit would be issued for the excess. The required reclassification ledger, source-allocation ordering, and approval policy are undecided. Numerical cases are recorded in `FEES_DATABASE_MIGRATION_REVIEW.md`.
- **Retroactive waivers:** an approved waiver that covers an existing due obligation is not automatically applied. Payment and credit application are blocked with `MONTHLY_OBLIGATION_WAIVER_REVIEW` until an administrator reconciles it. Whether approval should apply retroactively (and how paid months are treated) is undecided.
- **Session-change activation:** `students.session_id` represents the currently effective session. Activation is implemented in `server/src/index.js` as API-request middleware that calls `activateDueSessionChanges()` on every `/api/*` request. A background scheduler does not exist in the codebase; automatic activation between requests requires an external scheduler or cron job configured at deployment. This is a technical deployment dependency, not an unresolved business decision.
- **Effective-session resolver semantics:** `students.session_id` is the active session. `resolveEffectiveSession()` in `server/src/services/effectiveSessionService.js` is the single authoritative resolver for date-specific queries (historical or future).
- **Overpayment:** exact-balance rejection is APPROVED and FINAL. Any payment amount exceeding the student's outstanding eligible amount is rejected server-side. No credit, refund, or carry-forward is created.
- **Partial-month waivers:** not supported; a waiver must cover the full Gregorian month for fee treatment.

## Supporters

- Confirmed achievements and reports available to supporters.
- Whether donor names are visible to other supporters.
- Confirmed active projects, targets, and raised amounts.

## Dashboard Data Sources

- Whether the institution needs managed calendar events or schedules; no event or schedule data source currently exists.
- The authoritative source and visibility rules for announcements and notifications; no corresponding data source currently exists.
- Whether global search is required and which records and roles it should cover; no global search endpoint currently exists.

## Operations

- Number of concurrent computers and users.
- Internet reliability and hosting arrangement.
- Backup responsibility, retention, and restore procedure.
