USE `twenda_kumosi`;

ALTER TABLE `bookings`
  MODIFY COLUMN `status` ENUM('pending','accepted','rejected','cancelled','completed','expired') NOT NULL DEFAULT 'pending';

ALTER TABLE `users`
  ADD COLUMN IF NOT EXISTS `phone_verified` TINYINT(1) NOT NULL DEFAULT 0 AFTER `verification_expires_at`,
  ADD COLUMN IF NOT EXISTS `phone_verified_at` DATETIME DEFAULT NULL AFTER `phone_verified`,
  ADD COLUMN IF NOT EXISTS `identity_verified` TINYINT(1) NOT NULL DEFAULT 0 AFTER `phone_verified_at`,
  ADD COLUMN IF NOT EXISTS `identity_verified_at` DATETIME DEFAULT NULL AFTER `identity_verified`,
  ADD COLUMN IF NOT EXISTS `terms_accepted_at` DATETIME DEFAULT NULL AFTER `identity_verified_at`,
  ADD COLUMN IF NOT EXISTS `cancellation_count` INT UNSIGNED NOT NULL DEFAULT 0 AFTER `total_ratings`,
  ADD COLUMN IF NOT EXISTS `cancellation_rate` DECIMAL(5,2) NOT NULL DEFAULT 0.00 AFTER `cancellation_count`;

CREATE TABLE IF NOT EXISTS `conversations` (
  `id`            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `uuid`          CHAR(36) NOT NULL,
  `trip_id`       INT UNSIGNED NOT NULL,
  `booking_id`    INT UNSIGNED NOT NULL,
  `driver_id`     INT UNSIGNED NOT NULL,
  `passenger_id`  INT UNSIGNED NOT NULL,
  `created_at`    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_conversations_uuid` (`uuid`),
  UNIQUE KEY `uq_conversation_booking` (`booking_id`),
  INDEX `idx_conversations_pair` (`driver_id`, `passenger_id`),
  INDEX `idx_conversations_driver` (`driver_id`),
  INDEX `idx_conversations_passenger` (`passenger_id`),
  CONSTRAINT `fk_conversations_trip` FOREIGN KEY (`trip_id`) REFERENCES `trips`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_conversations_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_conversations_driver` FOREIGN KEY (`driver_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_conversations_passenger` FOREIGN KEY (`passenger_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `chat_messages` (
  `id`               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `uuid`             CHAR(36) NOT NULL,
  `conversation_id`  INT UNSIGNED NOT NULL,
  `sender_id`        INT UNSIGNED NOT NULL,
  `type`             ENUM('text','location','trip_status') NOT NULL DEFAULT 'text',
  `body`             TEXT DEFAULT NULL,
  `latitude`         DECIMAL(10,8) DEFAULT NULL,
  `longitude`        DECIMAL(11,8) DEFAULT NULL,
  `created_at`       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_chat_messages_uuid` (`uuid`),
  INDEX `idx_chat_conversation_created` (`conversation_id`, `created_at`),
  CONSTRAINT `fk_chat_conversation` FOREIGN KEY (`conversation_id`) REFERENCES `conversations`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_chat_sender` FOREIGN KEY (`sender_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO conversations (uuid, trip_id, booking_id, driver_id, passenger_id)
SELECT UUID(), b.trip_id, b.id, t.driver_id, b.passenger_id
FROM (
  SELECT t.driver_id, b.passenger_id, MAX(b.id) AS booking_id
  FROM bookings b
  JOIN trips t ON t.id = b.trip_id
  WHERE b.status = 'accepted'
  GROUP BY t.driver_id, b.passenger_id
) latest
JOIN bookings b ON b.id = latest.booking_id
JOIN trips t ON t.id = b.trip_id
LEFT JOIN conversations c ON c.driver_id = t.driver_id AND c.passenger_id = b.passenger_id
WHERE c.id IS NULL;
