-- Twenda Kumosi - regras de negocio de caronas
-- Execute em bancos existentes antes de usar a versao atual da API.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS phone_verified TINYINT(1) NOT NULL DEFAULT 0 AFTER email_verified_at,
  ADD COLUMN IF NOT EXISTS phone_verified_at DATETIME DEFAULT NULL AFTER phone_verified,
  ADD COLUMN IF NOT EXISTS identity_verified TINYINT(1) NOT NULL DEFAULT 0 AFTER phone_verified_at,
  ADD COLUMN IF NOT EXISTS identity_verified_at DATETIME DEFAULT NULL AFTER identity_verified,
  ADD COLUMN IF NOT EXISTS terms_accepted_at DATETIME DEFAULT NULL AFTER identity_verified_at,
  ADD COLUMN IF NOT EXISTS cancellation_count INT UNSIGNED NOT NULL DEFAULT 0 AFTER total_ratings,
  ADD COLUMN IF NOT EXISTS cancellation_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00 AFTER cancellation_count,
  ADD UNIQUE KEY IF NOT EXISTS uq_users_phone (phone);

ALTER TABLE trips
  ADD COLUMN IF NOT EXISTS pickup_points JSON DEFAULT NULL AFTER smoking_allowed,
  ADD COLUMN IF NOT EXISTS dropoff_points JSON DEFAULT NULL AFTER pickup_points,
  ADD COLUMN IF NOT EXISTS stops JSON DEFAULT NULL AFTER dropoff_points,
  ADD COLUMN IF NOT EXISTS conversation_preference ENUM('quiet','chatty','flexible') NOT NULL DEFAULT 'flexible' AFTER stops,
  ADD COLUMN IF NOT EXISTS air_conditioning TINYINT(1) NOT NULL DEFAULT 0 AFTER conversation_preference,
  ADD COLUMN IF NOT EXISTS music_allowed TINYINT(1) NOT NULL DEFAULT 0 AFTER air_conditioning,
  ADD COLUMN IF NOT EXISTS booking_mode ENUM('manual','automatic') NOT NULL DEFAULT 'manual' AFTER music_allowed,
  ADD UNIQUE KEY IF NOT EXISTS uq_trip_driver_route_time (driver_id, origin_city, dest_city, departure_date, departure_time, deleted_at);

CREATE TABLE IF NOT EXISTS conversations (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  uuid CHAR(36) NOT NULL,
  trip_id INT UNSIGNED NOT NULL,
  booking_id INT UNSIGNED NOT NULL,
  driver_id INT UNSIGNED NOT NULL,
  passenger_id INT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_conversations_uuid (uuid),
  UNIQUE KEY uq_conversation_booking (booking_id),
  INDEX idx_conversations_pair (driver_id, passenger_id),
  CONSTRAINT fk_conversations_trip FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,
  CONSTRAINT fk_conversations_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  CONSTRAINT fk_conversations_driver FOREIGN KEY (driver_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_conversations_passenger FOREIGN KEY (passenger_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS chat_messages (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  uuid CHAR(36) NOT NULL,
  conversation_id INT UNSIGNED NOT NULL,
  sender_id INT UNSIGNED NOT NULL,
  type ENUM('text','location','trip_status') NOT NULL DEFAULT 'text',
  body TEXT DEFAULT NULL,
  latitude DECIMAL(10,8) DEFAULT NULL,
  longitude DECIMAL(11,8) DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_chat_messages_uuid (uuid),
  INDEX idx_chat_conversation_created (conversation_id, created_at),
  CONSTRAINT fk_chat_conversation FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
  CONSTRAINT fk_chat_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE bookings
  MODIFY COLUMN status ENUM('pending','accepted','rejected','cancelled','completed','expired') NOT NULL DEFAULT 'pending';
