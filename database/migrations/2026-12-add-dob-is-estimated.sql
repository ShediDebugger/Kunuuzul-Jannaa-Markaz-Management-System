-- Add dob_is_estimated to students. Safe to run more than once.
SET @kjm_column_exists = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'students'
    AND COLUMN_NAME = 'dob_is_estimated'
);
SET @kjm_sql = IF(
  @kjm_column_exists = 0,
  'ALTER TABLE students ADD COLUMN dob_is_estimated BOOLEAN NOT NULL DEFAULT FALSE AFTER date_of_birth',
  'SELECT 1'
);
PREPARE kjm_stmt FROM @kjm_sql;
EXECUTE kjm_stmt;
DEALLOCATE PREPARE kjm_stmt;
