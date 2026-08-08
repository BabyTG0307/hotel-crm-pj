BEGIN;

ALTER TABLE staff
  ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN failed_login_attempts INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN locked_until TIMESTAMP(3),
  ADD COLUMN password_changed_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE TABLE audit_logs (
  audit_log_id SERIAL PRIMARY KEY,
  staff_id INTEGER REFERENCES staff(staff_id) ON DELETE SET NULL,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id VARCHAR(80),
  details JSONB,
  ip_address VARCHAR(64),
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX audit_logs_staff_id_idx ON audit_logs(staff_id);
CREATE INDEX audit_logs_created_at_idx ON audit_logs(created_at DESC);
CREATE INDEX audit_logs_entity_idx ON audit_logs(entity_type, entity_id);

COMMIT;
