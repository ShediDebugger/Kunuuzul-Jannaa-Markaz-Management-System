-- PROPOSED ONLY. Never applied to kjm_system.
-- Non-credit fees foundation. Assumes the base tables in database/schema.sql.
-- Billing months are Ethiopian months (1-12); Pagume has no row and is never billed.

CREATE TABLE IF NOT EXISTS billing_months (
    id INT NOT NULL AUTO_INCREMENT,
    academic_year_id INT NOT NULL,
    ec_year SMALLINT NOT NULL,
    ec_month TINYINT NOT NULL COMMENT '1 Meskerem .. 12 Nehase; Pagume is never a row',
    start_date DATE NOT NULL COMMENT 'Gregorian first day',
    end_date DATE NOT NULL COMMENT 'Gregorian last day',
    is_billable BOOLEAN NOT NULL DEFAULT TRUE,
    break_reason VARCHAR(255) NULL COMMENT 'Required when is_billable = false (e.g. Ramadan)',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_billing_month (academic_year_id, ec_month),
    UNIQUE KEY uk_billing_month_start (start_date),
    CONSTRAINT fk_billing_month_year FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE RESTRICT,
    CONSTRAINT chk_billing_month_number CHECK (ec_month BETWEEN 1 AND 12),
    CONSTRAINT chk_billing_month_dates CHECK (end_date >= start_date),
    CONSTRAINT chk_billing_month_break CHECK (is_billable = 1 OR break_reason IS NOT NULL)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
    CONSTRAINT fk_session_fee_plan_session FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE RESTRICT,
    CONSTRAINT fk_session_fee_plan_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT chk_session_fee_amount CHECK (monthly_amount >= 0.01 AND monthly_amount <= 99999999.99),
    CONSTRAINT chk_session_fee_period CHECK (valid_to IS NULL OR valid_to >= valid_from)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS monthly_fee_obligations (
    id INT NOT NULL AUTO_INCREMENT,
    student_id INT NOT NULL,
    billing_month_id INT NOT NULL,
    session_id INT NOT NULL,
    fee_plan_id INT NULL,
    fee_plan_valid_from_snapshot DATE NULL,
    fee_amount_snapshot DECIMAL(10,2) NOT NULL,
    expected_amount DECIMAL(10,2) NOT NULL,
    status ENUM('due','partial','paid','waived') NOT NULL DEFAULT 'due',
    waiver_request_id INT NULL COMMENT 'Approved free request covering this month',
    session_change_id INT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_monthly_obligation_student_month (student_id, billing_month_id),
    INDEX idx_monthly_obligation_month_status (billing_month_id, status),
    CONSTRAINT fk_obligation_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE RESTRICT,
    CONSTRAINT fk_obligation_month FOREIGN KEY (billing_month_id) REFERENCES billing_months(id) ON DELETE RESTRICT,
    CONSTRAINT fk_obligation_session FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE RESTRICT,
    CONSTRAINT fk_obligation_fee_plan FOREIGN KEY (fee_plan_id) REFERENCES session_fee_plans(id) ON DELETE RESTRICT,
    CONSTRAINT fk_obligation_waiver FOREIGN KEY (waiver_request_id) REFERENCES free_student_requests(id) ON DELETE RESTRICT,
    CONSTRAINT chk_obligation_amounts CHECK (fee_amount_snapshot >= 0 AND expected_amount >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS payment_monthly_obligations (
    id INT NOT NULL AUTO_INCREMENT,
    payment_id INT NOT NULL,
    obligation_id INT NOT NULL,
    amount_allocated DECIMAL(10,2) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_payment_obligation (payment_id, obligation_id),
    INDEX idx_payment_obligation_month (obligation_id),
    CONSTRAINT fk_payment_obligation_payment FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE RESTRICT,
    CONSTRAINT fk_payment_obligation_obligation FOREIGN KEY (obligation_id) REFERENCES monthly_fee_obligations(id) ON DELETE RESTRICT,
    CONSTRAINT chk_payment_obligation_amount CHECK (amount_allocated > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS payment_reversals (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    payment_id INT NOT NULL,
    reversed_amount DECIMAL(10,2) NOT NULL,
    reversed_by INT NOT NULL,
    reason TEXT NOT NULL,
    reversed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_payment_reversal_payment (payment_id),
    INDEX idx_payment_reversal_authorizer_date (reversed_by, reversed_at),
    CONSTRAINT fk_payment_reversal_payment FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE RESTRICT,
    CONSTRAINT fk_payment_reversal_authorizer FOREIGN KEY (reversed_by) REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT chk_reversal_amount CHECK (reversed_amount > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
    CONSTRAINT fk_payment_idempotency_payment FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE RESTRICT,
    CONSTRAINT fk_payment_idempotency_actor FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS student_session_changes (
    id INT NOT NULL AUTO_INCREMENT,
    student_id INT NOT NULL,
    previous_session_id INT NULL,
    new_session_id INT NOT NULL,
    requested_on DATE NOT NULL,
    effective_date DATE NOT NULL,
    changed_by INT NOT NULL,
    reason VARCHAR(255) NOT NULL,
    previous_fee_plan_id INT NULL,
    new_fee_plan_id INT NULL,
    previous_fee_snapshot DECIMAL(10,2) NULL,
    new_fee_snapshot DECIMAL(10,2) NULL,
    fee_difference DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_student_session_effective_date (student_id, effective_date),
    INDEX idx_student_session_history (student_id, effective_date),
    CONSTRAINT fk_student_session_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE RESTRICT,
    CONSTRAINT fk_student_session_previous FOREIGN KEY (previous_session_id) REFERENCES sessions(id) ON DELETE RESTRICT,
    CONSTRAINT fk_student_session_new FOREIGN KEY (new_session_id) REFERENCES sessions(id) ON DELETE RESTRICT,
    CONSTRAINT fk_student_session_actor FOREIGN KEY (changed_by) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Free status gains explicit months and an admin decision reason (guarded: safe twice).
SET @kjm_needs_free_alter := (
  SELECT COUNT(*) = 0 FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'free_student_requests'
    AND COLUMN_NAME = 'start_billing_month_id'
);
SET @kjm_free_sql := IF(@kjm_needs_free_alter,
  'ALTER TABLE free_student_requests ADD COLUMN start_billing_month_id INT NULL, ADD COLUMN end_billing_month_id INT NULL, ADD COLUMN decision_reason TEXT NULL, ADD CONSTRAINT fk_free_request_start_month FOREIGN KEY (start_billing_month_id) REFERENCES billing_months(id) ON DELETE RESTRICT, ADD CONSTRAINT fk_free_request_end_month FOREIGN KEY (end_billing_month_id) REFERENCES billing_months(id) ON DELETE RESTRICT',
  'SELECT 1');
PREPARE kjm_free_stmt FROM @kjm_free_sql;
EXECUTE kjm_free_stmt;
DEALLOCATE PREPARE kjm_free_stmt;

-- The financial core of a payment is immutable (from the review SQL).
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
