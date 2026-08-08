BEGIN;
ALTER TABLE interactions
  ADD COLUMN description TEXT,
  ADD COLUMN priority VARCHAR(20) NOT NULL DEFAULT 'Normal',
  ADD COLUMN assigned_to_staff_id INTEGER REFERENCES staff(staff_id) ON DELETE SET NULL,
  ADD COLUMN due_at TIMESTAMP(3),
  ADD COLUMN resolution_notes TEXT;

UPDATE interactions
SET due_at = reported_at + INTERVAL '48 hours'
WHERE status <> 'Resolved';

CREATE INDEX interactions_due_at_idx ON interactions(due_at);
CREATE INDEX interactions_assigned_to_staff_id_idx ON interactions(assigned_to_staff_id);
COMMIT;
