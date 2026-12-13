-- Idempotent MySQL 8.4 migration syncing:
-- 1. invoices.status: add PARTIALLY_PAID
-- 2. payments.payment_method: keep CARD for backward-compatible history & rollback
-- 3. audit_logs: expand action enum, nullable entity_id, 9 new columns, 6 composite indexes
-- 4. Reports v2 composite indexes on jobs, qc_records, stock_movements

-- 1. Expand InvoiceStatus enum with PARTIALLY_PAID
ALTER TABLE `invoices`
  MODIFY COLUMN `status` ENUM('DRAFT', 'ISSUED', 'PARTIALLY_PAID', 'PAID', 'CANCELLED') NOT NULL DEFAULT 'DRAFT';

-- 2. Keep PaymentMethod.CARD for historical records & safe rollback (blocked for new writes at DTO/UI)
ALTER TABLE `payments`
  MODIFY COLUMN `payment_method` ENUM('CASH', 'CARD', 'QR_TRANSFER') NOT NULL;

-- 3. Expand AuditLog action enum and allow nullable entity_id
ALTER TABLE `audit_logs`
  MODIFY COLUMN `action` ENUM(
    'CREATE',
    'UPDATE',
    'DELETE',
    'STATUS_CHANGE',
    'LOGIN',
    'LOGOUT',
    'LOGIN_FAILED',
    'PASSWORD_CHANGE',
    'PASSWORD_RESET',
    'PERMISSION_CHANGE',
    'CONFIG_CHANGE',
    'EXPORT',
    'ACCESS_DENIED'
  ) NOT NULL,
  MODIFY COLUMN `entity_id` INTEGER NULL;

-- 3a. Add missing audit_logs columns safely (idempotent across staging/prod/fresh DB)
SET @db_name = DATABASE();

SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'audit_logs' AND COLUMN_NAME = 'actor_name'),
  'SELECT 1',
  'ALTER TABLE `audit_logs` ADD COLUMN `actor_name` VARCHAR(150) NULL AFTER `user_id`'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'audit_logs' AND COLUMN_NAME = 'actor_email'),
  'SELECT 1',
  'ALTER TABLE `audit_logs` ADD COLUMN `actor_email` VARCHAR(255) NULL AFTER `actor_name`'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'audit_logs' AND COLUMN_NAME = 'actor_role'),
  'SELECT 1',
  'ALTER TABLE `audit_logs` ADD COLUMN `actor_role` VARCHAR(50) NULL AFTER `actor_email`'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'audit_logs' AND COLUMN_NAME = 'module'),
  'SELECT 1',
  'ALTER TABLE `audit_logs` ADD COLUMN `module` VARCHAR(50) NOT NULL DEFAULT ''GENERAL'' AFTER `actor_role`'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'audit_logs' AND COLUMN_NAME = 'entity_key'),
  'SELECT 1',
  'ALTER TABLE `audit_logs` ADD COLUMN `entity_key` VARCHAR(100) NULL AFTER `entity_id`'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'audit_logs' AND COLUMN_NAME = 'status'),
  'SELECT 1',
  'ALTER TABLE `audit_logs` ADD COLUMN `status` ENUM(''SUCCESS'', ''FAILURE'') NOT NULL DEFAULT ''SUCCESS'' AFTER `entity_key`'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'audit_logs' AND COLUMN_NAME = 'summary'),
  'SELECT 1',
  'ALTER TABLE `audit_logs` ADD COLUMN `summary` VARCHAR(500) NOT NULL DEFAULT '''' AFTER `status`'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'audit_logs' AND COLUMN_NAME = 'error_code'),
  'SELECT 1',
  'ALTER TABLE `audit_logs` ADD COLUMN `error_code` VARCHAR(100) NULL AFTER `after_data`'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'audit_logs' AND COLUMN_NAME = 'request_id'),
  'SELECT 1',
  'ALTER TABLE `audit_logs` ADD COLUMN `request_id` VARCHAR(64) NULL AFTER `user_agent`'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- 3b. Add missing audit_logs indexes safely
SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'audit_logs' AND INDEX_NAME = 'audit_logs_module_created_at_idx'),
  'SELECT 1',
  'CREATE INDEX `audit_logs_module_created_at_idx` ON `audit_logs`(`module`, `created_at` DESC)'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'audit_logs' AND INDEX_NAME = 'audit_logs_action_created_at_idx'),
  'SELECT 1',
  'CREATE INDEX `audit_logs_action_created_at_idx` ON `audit_logs`(`action`, `created_at` DESC)'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'audit_logs' AND INDEX_NAME = 'audit_logs_actor_role_created_at_idx'),
  'SELECT 1',
  'CREATE INDEX `audit_logs_actor_role_created_at_idx` ON `audit_logs`(`actor_role`, `created_at` DESC)'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'audit_logs' AND INDEX_NAME = 'audit_logs_status_created_at_idx'),
  'SELECT 1',
  'CREATE INDEX `audit_logs_status_created_at_idx` ON `audit_logs`(`status`, `created_at` DESC)'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'audit_logs' AND INDEX_NAME = 'audit_logs_user_id_created_at_idx'),
  'SELECT 1',
  'CREATE INDEX `audit_logs_user_id_created_at_idx` ON `audit_logs`(`user_id`, `created_at` DESC)'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'audit_logs' AND INDEX_NAME = 'audit_logs_request_id_idx'),
  'SELECT 1',
  'CREATE INDEX `audit_logs_request_id_idx` ON `audit_logs`(`request_id`)'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- 4. Add Reports v2 composite indexes safely
SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'jobs' AND INDEX_NAME = 'jobs_status_completed_at_idx'),
  'SELECT 1',
  'CREATE INDEX `jobs_status_completed_at_idx` ON `jobs`(`status`, `completed_at`)'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'qc_records' AND INDEX_NAME = 'qc_records_created_at_idx'),
  'SELECT 1',
  'CREATE INDEX `qc_records_created_at_idx` ON `qc_records`(`created_at`)'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (SELECT IF(
  EXISTS(SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'stock_movements' AND INDEX_NAME = 'stock_movements_created_at_movement_type_item_id_idx'),
  'SELECT 1',
  'CREATE INDEX `stock_movements_created_at_movement_type_item_id_idx` ON `stock_movements`(`created_at`, `movement_type`, `item_id`)'
));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
