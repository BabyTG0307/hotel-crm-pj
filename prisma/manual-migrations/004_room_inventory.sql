ALTER TABLE room_types ADD COLUMN inventory INTEGER NOT NULL DEFAULT 0 CHECK (inventory >= 0);
