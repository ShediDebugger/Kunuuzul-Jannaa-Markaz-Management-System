-- REVIEW ONLY. NOT EXECUTED.
-- Final corrected review draft for the Fees & Payments database migration.
-- Supersedes: fees_database_readiness_migration_draft.sql only after approval.
-- Existing financial tables and historical records are preserved.

-- PRE-MIGRATION REQUIREMENTS (human review, do not execute automatically):
-- 1. Confirm backup and restore.
-- 2. Confirm MySQL/MariaDB major/minor version and engine.
-- 3. Confirm session names and legacy mappings.
-- 4. Confirm whether the existing fee_plans table represents levels as well as sessions.
-- 5. Review the migration-gated next-month session-change/credit workflow and transaction-test it on a disposable target-version database.
-- 6. Idempotency keys are permanent; there is no expiry or cleanup policy.
-- 7. Approve an auditable mapping/backfill plan for legacy payments and monthly obligations.
-- 8. Confirm transaction and locking behavior against the actual target server.
-- 9. MySQL/MariaDB DDL is not transactional. Apply in the reviewed order only after a
--    verified backup, and plan how a partially applied migration will be inspected and rerun.

-- Existing payments.id and fee_plans.id use signed INT in database/schema.sql.
-- Existing sessions.id and students.id use signed INT in database/schema.sql.
-- Proposed snapshot foreign keys use those exact signed INT types.

-- Free/waiver audit fields. Existing approved_by and decision_date are reused for authorization and date.
ALTER TABLE free_student_requests
    ADD COLUMN free_type ENUM('completely_free','waived') NULL COMMENT 'Required for approved free/waiver records; NULL for unclassified legacy requests',
    ADD COLUMN session_id_snapshot INT NULL COMMENT 'Applicable session at authorization; preserved for audit',
    ADD COLUMN fee_context_snapshot DECIMAL(10,2) NULL COMMENT 'Applicable expected fee context; never interpreted as cash paid',
    ADD COLUMN effective_from DATE NULL COMMENT 'First date the authorization is valid',
    ADD COLUMN effective_to DATE NULL COMMENT 'Optional end date; NULL means remains valid',
    ADD INDEX idx_free_request_session_snapshot (session_id_snapshot),
    ADD INDEX idx_free_request_student_effective (student_id, effective_from, effective_to, id),
    ADD CONSTRAINT fk_free_request_session_snapshot FOREIGN KEY (session_id_snapshot) REFERENCES sessions(id) ON DELETE RESTRICT,
    ADD CONSTRAINT chk_free_request_context CHECK (fee_context_snapshot IS NULL OR fee_context_snapshot >= 0),
    ADD CONSTRAINT chk_free_request_effective_period CHECK (effective_to IS NULL OR effective_from IS NULL OR effective_to >= effective_from);

ALTER TABLE payments
    ADD COLUMN payer_name VARCHAR(150) NULL COMMENT 'Durable payer identity; NULL requires review for legacy payments',
    ADD COLUMN payer_relationship VARCHAR(100) NULL COMMENT 'Approved values: Student (Self) or Family; NULL for unverified legacy data',
    ADD COLUMN student_session_id_snapshot INT NULL COMMENT 'Session id at payment time; not recalculated',
    ADD COLUMN student_session_name_snapshot VARCHAR(100) NULL COMMENT 'Original session label at payment time; preserves imported alias text',
    ADD COLUMN session_fee_snapshot DECIMAL(10,2) NULL COMMENT 'Session fee at payment time; NULL for unverifiable legacy payments',
    ADD COLUMN fee_plan_id_snapshot INT NULL COMMENT 'Canonical session fee plan version snapshot',
    ADD COLUMN fee_plan_valid_from_snapshot DATE NULL COMMENT 'Effective date of the fee plan snapshot',
    ADD COLUMN billing_period VARCHAR(255) NULL COMMENT 'Comma-separated Gregorian YYYY-MM periods covered',
    ADD COLUMN obligation_amount_snapshot DECIMAL(10,2) NULL COMMENT 'Exact obligation due at payment time',
    ADD COLUMN idempotency_key VARCHAR(64) NULL COMMENT 'Client request key; may be NULL for old payments',
    ADD UNIQUE KEY uk_payments_idempotency_key (idempotency_key),
    ADD INDEX idx_payments_snapshot_session (student_session_id_snapshot),
    ADD INDEX idx_payments_snapshot_fee_plan (fee_plan_id_snapshot),
    ADD CONSTRAINT chk_payment_payer_relationship
        CHECK (payer_relationship IS NULL OR payer_relationship IN ('Student (Self)', 'Family'));

-- Required by the confirmed payment-method list. Application route/UI must also support `other`.
ALTER TABLE payments
    MODIFY COLUMN payment_method ENUM('cash','e_birr','cbe','other') NOT NULL;

-- Monthly fee version. New/changed monthly fees apply only to obligations whose month starts
-- on or after valid_from; no fee amount or effective date is seeded by this review draft.
CREATE TABLE IF NOT EXISTS session_fee_plans (
    id INT NOT NULL AUTO_INCREMENT,
    session_id INT NOT NULL,
    monthly_amount DECIMAL(10,2) NOT NULL,
    valid_from DATE NOT NULL,
    valid_to DATE NULL,
    created_by INT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_session_fee_effective_date (session_id, valid_from),
    INDEX idx_session_fee_lookup (session_id, valid_from, valid_to),
    CONSTRAINT fk_session_fee_session FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE RESTRICT,
    CONSTRAINT fk_session_fee_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT chk_session_fee_amount CHECK (monthly_amount >= 0.01 AND monthly_amount <= 99999999.99),
    CONSTRAINT chk_session_fee_period CHECK (valid_to IS NULL OR valid_to >= valid_from),
    CONSTRAINT chk_session_fee_month_start CHECK (DAY(valid_from) = 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- A known monthly obligation snapshots the canonical session and fee version. Unknown fees
-- deliberately have no obligation row and are reported as unknown, never as zero.
CREATE TABLE IF NOT EXISTS monthly_fee_obligations (
    id INT NOT NULL AUTO_INCREMENT,
    student_id INT NOT NULL,
    session_id INT NOT NULL,
    fee_plan_id INT NOT NULL,
    fee_plan_valid_from_snapshot DATE NOT NULL,
    fee_amount_snapshot DECIMAL(10,2) NOT NULL,
    source_session_name_snapshot VARCHAR(100) NOT NULL COMMENT 'Original student session label; not rewritten to canonical alias',
    billing_month CHAR(7) NOT NULL COMMENT 'Gregorian YYYY-MM',
    expected_amount DECIMAL(10,2) NOT NULL COMMENT 'Zero only for an authorized full-month waiver',
    credit_applied_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    session_change_id INT NULL,
    status ENUM('due','paid','waived') NOT NULL DEFAULT 'due',
    waiver_request_id INT NULL,
    settled_payment_id INT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_monthly_obligation_student_month (student_id, billing_month),
    INDEX idx_monthly_obligation_month_status (billing_month, status),
    INDEX idx_monthly_obligation_session_month (session_id, billing_month),
    INDEX idx_monthly_obligation_fee_plan (fee_plan_id),
    INDEX idx_monthly_obligation_payment (settled_payment_id),
    INDEX idx_monthly_obligation_session_change (session_change_id),
    CONSTRAINT fk_monthly_obligation_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE RESTRICT,
    CONSTRAINT fk_monthly_obligation_session FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE RESTRICT,
    CONSTRAINT fk_monthly_obligation_fee_plan FOREIGN KEY (fee_plan_id) REFERENCES session_fee_plans(id) ON DELETE RESTRICT,
    CONSTRAINT fk_monthly_obligation_waiver FOREIGN KEY (waiver_request_id) REFERENCES free_student_requests(id) ON DELETE RESTRICT,
    CONSTRAINT fk_monthly_obligation_payment FOREIGN KEY (settled_payment_id) REFERENCES payments(id) ON DELETE RESTRICT,
    CONSTRAINT chk_monthly_obligation_month CHECK (billing_month REGEXP '^[0-9]{4}-(0[1-9]|1[0-2])$'),
    CONSTRAINT chk_monthly_obligation_amounts CHECK (
        fee_amount_snapshot >= 0.01 AND expected_amount >= 0 AND expected_amount <= fee_amount_snapshot
        AND credit_applied_amount >= 0 AND credit_applied_amount <= expected_amount
    ),
    CONSTRAINT chk_monthly_obligation_state CHECK (
        (status = 'due' AND settled_payment_id IS NULL AND waiver_request_id IS NULL AND expected_amount = fee_amount_snapshot)
        OR         (status = 'paid' AND (settled_payment_id IS NOT NULL OR credit_applied_amount = expected_amount) AND waiver_request_id IS NULL AND expected_amount = fee_amount_snapshot)
        OR (status = 'waived' AND settled_payment_id IS NULL AND waiver_request_id IS NOT NULL AND expected_amount = 0)
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Cash payments can settle one or more full monthly obligations. The unique natural key on
-- monthly_fee_obligations plus row locking prevents duplicate active settlement. Allocation
-- history is retained when a payment is reversed; a later settlement adds a new allocation.
CREATE TABLE IF NOT EXISTS payment_monthly_obligations (
    id INT NOT NULL AUTO_INCREMENT,
    payment_id INT NOT NULL,
    obligation_id INT NOT NULL,
    amount_allocated DECIMAL(10,2) NOT NULL,
    billing_month_snapshot CHAR(7) NULL COMMENT 'Gregorian month at allocation time; NULL for unverified legacy rows',
    session_id_snapshot INT NULL,
    source_session_name_snapshot VARCHAR(100) NULL,
    fee_plan_id_snapshot INT NULL,
    fee_plan_valid_from_snapshot DATE NULL,
    fee_amount_snapshot DECIMAL(10,2) NULL,
    expected_amount_snapshot DECIMAL(10,2) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_payment_monthly_obligation (payment_id, obligation_id),
    INDEX idx_payment_obligation_history (obligation_id, payment_id),
    INDEX idx_payment_obligation_month_snapshot (billing_month_snapshot, payment_id),
    CONSTRAINT fk_payment_monthly_payment FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE RESTRICT,
    CONSTRAINT fk_payment_monthly_obligation FOREIGN KEY (obligation_id) REFERENCES monthly_fee_obligations(id) ON DELETE RESTRICT,
    CONSTRAINT chk_payment_monthly_amount CHECK (amount_allocated > 0),
    CONSTRAINT chk_payment_monthly_snapshot_month CHECK (
        billing_month_snapshot IS NULL OR billing_month_snapshot REGEXP '^[0-9]{4}-(0[1-9]|1[0-2])$'
    ),
    CONSTRAINT chk_payment_monthly_snapshot_amount CHECK (
        expected_amount_snapshot IS NULL OR amount_allocated <= expected_amount_snapshot
    ),
    CONSTRAINT chk_payment_monthly_snapshot_fee CHECK (
        fee_amount_snapshot IS NULL OR expected_amount_snapshot IS NULL
        OR expected_amount_snapshot <= fee_amount_snapshot
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS session_aliases (
    id INT NOT NULL AUTO_INCREMENT,
    alias_name VARCHAR(50) NOT NULL,
    canonical_session_id INT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_session_alias_name (alias_name),
    INDEX idx_session_alias_canonical (canonical_session_id),
    CONSTRAINT fk_session_alias_canonical FOREIGN KEY (canonical_session_id) REFERENCES sessions(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Legacy session mapping is intentionally omitted as DML. It requires authoritative data review.
-- Proposed canonical rows: Ganama, Asrii, G&A, Shiftii, Oolmaya, Adaarii, Galgala.
-- Proposed compatibility mapping: Bultii -> Adaarii.

CREATE TABLE IF NOT EXISTS student_session_changes (
    id INT NOT NULL AUTO_INCREMENT,
    student_id INT NOT NULL,
    previous_session_id INT NULL,
    new_session_id INT NOT NULL,
    requested_on DATE NOT NULL,
    effective_date DATE NOT NULL,
    changed_by INT NOT NULL,
    reason VARCHAR(255) NOT NULL,
    previous_fee_plan_id INT NOT NULL,
    new_fee_plan_id INT NOT NULL,
    previous_fee_snapshot DECIMAL(10,2) NULL,
    new_fee_snapshot DECIMAL(10,2) NULL,
    fee_difference DECIMAL(10,2) NOT NULL,
    upgrade_difference DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    previous_payment_id INT NULL,
    valid_amount_paid_snapshot DECIMAL(10,2) NULL,
    outstanding_difference DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    credit_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    credit_status ENUM('not_applicable','due','issued') NOT NULL DEFAULT 'not_applicable',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_student_session_effective_date (student_id, effective_date),
    INDEX idx_student_session_history (student_id, effective_date),
    INDEX idx_student_session_effective (effective_date, student_id),
    INDEX idx_student_session_new_session (new_session_id),
    INDEX idx_student_session_previous_fee_plan (previous_fee_plan_id),
    INDEX idx_student_session_new_fee_plan (new_fee_plan_id),
    CONSTRAINT fk_student_session_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE RESTRICT,
    CONSTRAINT fk_student_session_previous FOREIGN KEY (previous_session_id) REFERENCES sessions(id) ON DELETE RESTRICT,
    CONSTRAINT fk_student_session_new FOREIGN KEY (new_session_id) REFERENCES sessions(id) ON DELETE RESTRICT,
    CONSTRAINT fk_student_session_previous_fee_plan FOREIGN KEY (previous_fee_plan_id) REFERENCES session_fee_plans(id) ON DELETE RESTRICT,
    CONSTRAINT fk_student_session_new_fee_plan FOREIGN KEY (new_fee_plan_id) REFERENCES session_fee_plans(id) ON DELETE RESTRICT,
    CONSTRAINT fk_student_session_actor FOREIGN KEY (changed_by) REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT fk_student_session_previous_payment FOREIGN KEY (previous_payment_id) REFERENCES payments(id) ON DELETE RESTRICT,
    CONSTRAINT chk_student_session_difference CHECK (upgrade_difference >= 0 AND outstanding_difference >= 0),
    CONSTRAINT chk_student_session_paid_snapshot CHECK (valid_amount_paid_snapshot IS NULL OR valid_amount_paid_snapshot >= 0),
    CONSTRAINT chk_student_session_credit CHECK (
        credit_amount >= 0 AND (valid_amount_paid_snapshot IS NULL OR credit_amount <= valid_amount_paid_snapshot)
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE monthly_fee_obligations
    ADD CONSTRAINT fk_monthly_obligation_session_change
    FOREIGN KEY (session_change_id) REFERENCES student_session_changes(id) ON DELETE RESTRICT;

-- Separate durable reversal event; the original payment is never deleted or overwritten.
CREATE TABLE IF NOT EXISTS payment_reversals (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    payment_id INT NOT NULL,
    reversed_amount DECIMAL(10,2) NOT NULL,
    reversed_by INT NOT NULL,
    reason TEXT NOT NULL,
    reversed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_payment_reversal_payment
        FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE RESTRICT,
    CONSTRAINT fk_payment_reversal_authorizer
        FOREIGN KEY (reversed_by) REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT chk_reversal_amount CHECK (reversed_amount > 0),
    UNIQUE KEY uk_payment_reversal_payment (payment_id),
    INDEX idx_payment_reversal_authorizer_date (reversed_by, reversed_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Durable duplicate-submission protection. Request keys are permanent: there is
-- no expiry or cleanup policy.
CREATE TABLE IF NOT EXISTS payment_idempotency_keys (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    request_key VARCHAR(64) NOT NULL,
    payload_hash CHAR(64) NOT NULL,
    payment_id INT NULL,
    actor_user_id INT NOT NULL,
    status ENUM('pending','completed','failed') NOT NULL DEFAULT 'pending',
    response_status VARCHAR(30) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_payment_request_key (request_key),
    CONSTRAINT fk_payment_idempotency_payment
        FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE RESTRICT,
    CONSTRAINT fk_payment_idempotency_actor
        FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- The financial core of a payment is immutable. Corrections are recorded as
-- reversals, never by editing or deleting the original receipt.
DROP TRIGGER IF EXISTS payments_immutable_financial_core;
DELIMITER $$
CREATE TRIGGER payments_immutable_financial_core
BEFORE UPDATE ON payments
FOR EACH ROW
BEGIN
    IF NEW.receipt_number <> OLD.receipt_number
       OR NEW.student_id <> OLD.student_id
       OR NEW.amount <> OLD.amount
       OR NEW.payment_method <> OLD.payment_method
       OR NEW.payment_date <> OLD.payment_date
       OR NEW.received_by <> OLD.received_by THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'The financial core of a payment is immutable; record a reversal instead';
    END IF;
END$$
DELIMITER ;

-- BLOCKED ACCOUNTING GAP: a downgrade can compute credit from cash that remains
-- allocated to the same monthly obligation. Without an approved reclassification
-- ledger (credit_id -> source payment allocation -> amount moved), the same money
-- would be represented as both allocated cash and available credit. Application
-- code therefore blocks positive cash-backed credit issuance. Do not seed or
-- enable this workflow until the policy and ledger are approved.
CREATE TABLE IF NOT EXISTS student_credits (
    id INT NOT NULL AUTO_INCREMENT,
    student_id INT NOT NULL,
    source_session_change_id INT NULL,
    source_payment_id INT NULL,
    original_amount DECIMAL(10,2) NOT NULL,
    remaining_amount DECIMAL(10,2) NOT NULL,
    reason VARCHAR(255) NOT NULL,
    created_by INT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_credit_source_session_change (source_session_change_id),
    UNIQUE KEY uk_credit_source_payment (source_payment_id),
    INDEX idx_student_credit_balance (student_id, remaining_amount),
    CONSTRAINT fk_student_credit_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE RESTRICT,
    CONSTRAINT fk_student_credit_session_change FOREIGN KEY (source_session_change_id) REFERENCES student_session_changes(id) ON DELETE RESTRICT,
    CONSTRAINT fk_student_credit_source_payment FOREIGN KEY (source_payment_id) REFERENCES payments(id) ON DELETE RESTRICT,
    CONSTRAINT fk_student_credit_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT chk_student_credit_amounts CHECK (
        original_amount >= 0.01 AND remaining_amount >= 0 AND remaining_amount <= original_amount
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS student_credit_usage (
    id INT NOT NULL AUTO_INCREMENT,
    credit_id INT NOT NULL,
    obligation_id INT NOT NULL,
    payment_id INT NULL COMMENT 'NULL for credit-only settlement; usage never creates a receipt',
    amount_used DECIMAL(10,2) NOT NULL,
    usage_request_key VARCHAR(64) NOT NULL,
    payload_hash CHAR(64) NOT NULL,
    response_snapshot LONGTEXT NULL COMMENT 'Exact successful response for permanent idempotent replay',
    used_by INT NOT NULL,
    used_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_credit_usage_request_key (usage_request_key),
    INDEX idx_credit_usage_obligation_credit (obligation_id, credit_id),
    INDEX idx_credit_usage_credit (credit_id, used_at),
    CONSTRAINT fk_credit_usage_credit FOREIGN KEY (credit_id) REFERENCES student_credits(id) ON DELETE RESTRICT,
    CONSTRAINT fk_credit_usage_obligation FOREIGN KEY (obligation_id) REFERENCES monthly_fee_obligations(id) ON DELETE RESTRICT,
    CONSTRAINT fk_credit_usage_actor FOREIGN KEY (used_by) REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT chk_credit_usage_amount CHECK (amount_used >= 0.01),
    CONSTRAINT chk_credit_usage_no_payment CHECK (payment_id IS NULL)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- PROPOSED CREDIT MOVEMENT LEDGER. Migration remains BLOCKED and this SQL has not been executed.
-- The ledger is append-only. student_credits.remaining_amount is a derived cache and must
-- reconcile to the ledger: remaining = SUM(created/applied/corrections/reversals).
-- CREATE TABLE student_credit_ledger (proposed, NOT executed: migration blocked until approved)
--     id INT NOT NULL AUTO_INCREMENT,
--     student_id INT NOT NULL,
--     credit_id INT NOT NULL,
--     operation ENUM(
--         'CREDIT_CREATED',
--         'CREDIT_APPLIED',
--         'CREDIT_CORRECTED',
--         'CREDIT_REVERSAL'
--     ) NOT NULL,
--     amount DECIMAL(10,2) NOT NULL,
--     signed_delta DECIMAL(11,2) NOT NULL COMMENT 'Positive adds available credit; negative removes it',
--     original_entry_id INT NULL COMMENT 'Required for every compensating correction or reversal',
--     usage_id INT NULL,
--     obligation_id INT NULL,
--     source_session_change_id INT NULL,
--     source_payment_id INT NULL,
--     source_allocation_id INT NULL,
--     admin_user_id INT NOT NULL,
--     reason VARCHAR(255) NOT NULL,
--     request_key VARCHAR(64) NOT NULL,
--     payload_hash CHAR(64) NOT NULL,
--     response_snapshot LONGTEXT NULL,
--     created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
--     PRIMARY KEY (id),
--     UNIQUE KEY uk_credit_ledger_request_key (request_key),
--     UNIQUE KEY uk_credit_ledger_usage (usage_id, operation),
--     INDEX idx_credit_ledger_credit_history (credit_id, created_at, id),
--     INDEX idx_credit_ledger_student_history (student_id, created_at, id),
--     INDEX idx_credit_ledger_original (original_entry_id),
--     INDEX idx_credit_ledger_obligation (obligation_id),
--     CONSTRAINT fk_credit_ledger_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE RESTRICT,
--     CONSTRAINT fk_credit_ledger_credit FOREIGN KEY (credit_id) REFERENCES student_credits(id) ON DELETE RESTRICT,
--     CONSTRAINT fk_credit_ledger_original FOREIGN KEY (original_entry_id) REFERENCES student_credit_ledger(id) ON DELETE RESTRICT,
--     CONSTRAINT fk_credit_ledger_usage FOREIGN KEY (usage_id) REFERENCES student_credit_usage(id) ON DELETE RESTRICT,
--     CONSTRAINT fk_credit_ledger_obligation FOREIGN KEY (obligation_id) REFERENCES monthly_fee_obligations(id) ON DELETE RESTRICT,
--     CONSTRAINT fk_credit_ledger_session_change FOREIGN KEY (source_session_change_id) REFERENCES student_session_changes(id) ON DELETE RESTRICT,
--     CONSTRAINT fk_credit_ledger_payment FOREIGN KEY (source_payment_id) REFERENCES payments(id) ON DELETE RESTRICT,
--     CONSTRAINT fk_credit_ledger_allocation FOREIGN KEY (source_allocation_id) REFERENCES payment_monthly_obligations(id) ON DELETE RESTRICT,
--     CONSTRAINT fk_credit_ledger_admin FOREIGN KEY (admin_user_id) REFERENCES users(id) ON DELETE RESTRICT,
--     CONSTRAINT chk_credit_ledger_amount CHECK (amount >= 0.01),
--     CONSTRAINT chk_credit_ledger_delta CHECK (signed_delta <> 0),
--     CONSTRAINT chk_credit_ledger_correction_reference CHECK (
--         (operation IN ('CREDIT_CORRECTED', 'CREDIT_REVERSAL') AND original_entry_id IS NOT NULL)
--         OR (operation IN ('CREDIT_CREATED', 'CREDIT_APPLIED') AND original_entry_id IS NULL)
--     )
-- ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Accounting reconciliation invariants (database triggers or application transaction checks):
-- Available credit = SUM(signed_delta) for each credit_id.
-- CREDIT_CREATED: signed_delta = +created amount.
-- CREDIT_APPLIED: signed_delta = -applied amount.
-- CREDIT_CORRECTED: signed_delta = replacement amount - original entry amount.
-- CREDIT_REVERSAL: signed_delta = +restored application amount.
-- Original ledger entries are never updated or deleted. Duplicate requests are rejected by request_key.
-- Cash and credit must remain separate. A credit ledger entry never creates a payment or receipt.
-- Before cash-backed downgrade credit can exist, the allocation reclassification policy and
-- source-allocation ordering must be approved; application still blocks that case.
