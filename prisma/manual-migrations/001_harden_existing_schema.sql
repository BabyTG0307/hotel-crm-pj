BEGIN;

ALTER TABLE bookings
  ALTER COLUMN arrival_date TYPE TIMESTAMP(3) USING NULLIF(arrival_date, '')::timestamp,
  ALTER COLUMN arrival_date SET NOT NULL;

ALTER TABLE payments
  ALTER COLUMN reservation_status_date TYPE TIMESTAMP(3)
    USING NULLIF(reservation_status_date, '')::timestamp,
  ALTER COLUMN reservation_status_date SET NOT NULL;

ALTER TABLE interactions
  ALTER COLUMN reported_at TYPE TIMESTAMP(3) USING NULLIF(reported_at, '')::timestamp,
  ALTER COLUMN reported_at SET NOT NULL,
  ALTER COLUMN resolved_at TYPE TIMESTAMP(3) USING NULLIF(resolved_at, '')::timestamp;

ALTER TABLE hotels
  ALTER COLUMN hotel_id SET NOT NULL,
  ALTER COLUMN name SET NOT NULL,
  ALTER COLUMN type SET NOT NULL,
  ADD CONSTRAINT hotels_pkey PRIMARY KEY (hotel_id);

ALTER TABLE room_types
  ALTER COLUMN room_type_id SET NOT NULL,
  ALTER COLUMN hotel_id SET NOT NULL,
  ALTER COLUMN code SET NOT NULL,
  ADD CONSTRAINT room_types_pkey PRIMARY KEY (room_type_id),
  ADD CONSTRAINT room_types_hotel_id_code_key UNIQUE (hotel_id, code);

ALTER TABLE guests
  ALTER COLUMN guest_id SET NOT NULL,
  ALTER COLUMN first_name SET NOT NULL,
  ALTER COLUMN last_name SET NOT NULL,
  ALTER COLUMN email SET NOT NULL,
  ALTER COLUMN phone SET NOT NULL,
  ALTER COLUMN country SET NOT NULL,
  ALTER COLUMN is_repeated_guest SET NOT NULL,
  ALTER COLUMN is_repeated_guest SET DEFAULT false,
  ALTER COLUMN previous_cancellations SET NOT NULL,
  ALTER COLUMN previous_cancellations SET DEFAULT 0,
  ALTER COLUMN previous_bookings_not_canceled SET NOT NULL,
  ALTER COLUMN previous_bookings_not_canceled SET DEFAULT 0,
  ADD CONSTRAINT guests_pkey PRIMARY KEY (guest_id);

ALTER TABLE bookings
  ALTER COLUMN booking_id SET NOT NULL,
  ALTER COLUMN guest_id SET NOT NULL,
  ALTER COLUMN hotel_id SET NOT NULL,
  ALTER COLUMN room_type_id SET NOT NULL,
  ALTER COLUMN nights_weekend SET NOT NULL,
  ALTER COLUMN nights_week SET NOT NULL,
  ALTER COLUMN lead_time SET NOT NULL,
  ALTER COLUMN adults SET NOT NULL,
  ALTER COLUMN children SET NOT NULL,
  ALTER COLUMN babies SET NOT NULL,
  ALTER COLUMN adr SET NOT NULL,
  ALTER COLUMN is_canceled SET NOT NULL,
  ALTER COLUMN is_canceled SET DEFAULT false,
  ALTER COLUMN market_segment SET NOT NULL,
  ALTER COLUMN distribution_channel SET NOT NULL,
  ALTER COLUMN deposit_type SET NOT NULL,
  ALTER COLUMN customer_type SET NOT NULL,
  ALTER COLUMN special_requests SET NOT NULL,
  ALTER COLUMN reservation_status SET NOT NULL,
  ADD CONSTRAINT bookings_pkey PRIMARY KEY (booking_id);

ALTER TABLE payments
  ALTER COLUMN payment_id SET NOT NULL,
  ALTER COLUMN booking_id SET NOT NULL,
  ALTER COLUMN amount SET NOT NULL,
  ALTER COLUMN payment_method SET NOT NULL,
  ALTER COLUMN payment_status SET NOT NULL,
  ALTER COLUMN deposit_type SET NOT NULL,
  ADD CONSTRAINT payments_pkey PRIMARY KEY (payment_id),
  ADD CONSTRAINT payments_booking_id_key UNIQUE (booking_id);

ALTER TABLE interactions
  ALTER COLUMN interaction_id SET NOT NULL,
  ALTER COLUMN booking_id SET NOT NULL,
  ALTER COLUMN guest_id SET NOT NULL,
  ALTER COLUMN hotel_id SET NOT NULL,
  ALTER COLUMN category SET NOT NULL,
  ALTER COLUMN channel SET NOT NULL,
  ALTER COLUMN status SET NOT NULL,
  ADD CONSTRAINT interactions_pkey PRIMARY KEY (interaction_id);

ALTER TABLE room_types
  ADD CONSTRAINT room_types_hotel_id_fkey FOREIGN KEY (hotel_id) REFERENCES hotels(hotel_id);
ALTER TABLE bookings
  ADD CONSTRAINT bookings_guest_id_fkey FOREIGN KEY (guest_id) REFERENCES guests(guest_id),
  ADD CONSTRAINT bookings_hotel_id_fkey FOREIGN KEY (hotel_id) REFERENCES hotels(hotel_id),
  ADD CONSTRAINT bookings_room_type_id_fkey FOREIGN KEY (room_type_id) REFERENCES room_types(room_type_id);
ALTER TABLE payments
  ADD CONSTRAINT payments_booking_id_fkey FOREIGN KEY (booking_id) REFERENCES bookings(booking_id);
ALTER TABLE interactions
  ADD CONSTRAINT interactions_booking_id_fkey FOREIGN KEY (booking_id) REFERENCES bookings(booking_id),
  ADD CONSTRAINT interactions_guest_id_fkey FOREIGN KEY (guest_id) REFERENCES guests(guest_id),
  ADD CONSTRAINT interactions_hotel_id_fkey FOREIGN KEY (hotel_id) REFERENCES hotels(hotel_id);

CREATE INDEX bookings_guest_id_idx ON bookings(guest_id);
CREATE INDEX bookings_hotel_id_idx ON bookings(hotel_id);
CREATE INDEX bookings_arrival_date_idx ON bookings(arrival_date);
CREATE INDEX interactions_status_idx ON interactions(status);

CREATE SEQUENCE hotels_hotel_id_seq;
SELECT setval('hotels_hotel_id_seq', (SELECT max(hotel_id) FROM hotels));
ALTER TABLE hotels ALTER COLUMN hotel_id SET DEFAULT nextval('hotels_hotel_id_seq');

CREATE SEQUENCE room_types_room_type_id_seq;
SELECT setval('room_types_room_type_id_seq', (SELECT max(room_type_id) FROM room_types));
ALTER TABLE room_types ALTER COLUMN room_type_id SET DEFAULT nextval('room_types_room_type_id_seq');

CREATE SEQUENCE guests_guest_id_seq;
SELECT setval('guests_guest_id_seq', (SELECT max(guest_id) FROM guests));
ALTER TABLE guests ALTER COLUMN guest_id SET DEFAULT nextval('guests_guest_id_seq');

CREATE SEQUENCE bookings_booking_id_seq;
SELECT setval('bookings_booking_id_seq', (SELECT max(booking_id) FROM bookings));
ALTER TABLE bookings ALTER COLUMN booking_id SET DEFAULT nextval('bookings_booking_id_seq');

CREATE SEQUENCE payments_payment_id_seq;
SELECT setval('payments_payment_id_seq', (SELECT max(payment_id) FROM payments));
ALTER TABLE payments ALTER COLUMN payment_id SET DEFAULT nextval('payments_payment_id_seq');

CREATE SEQUENCE interactions_interaction_id_seq;
SELECT setval('interactions_interaction_id_seq', (SELECT max(interaction_id) FROM interactions));
ALTER TABLE interactions ALTER COLUMN interaction_id SET DEFAULT nextval('interactions_interaction_id_seq');

CREATE TABLE staff (
  staff_id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'front_desk'
    CHECK (role IN ('front_desk', 'manager', 'admin')),
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMIT;
