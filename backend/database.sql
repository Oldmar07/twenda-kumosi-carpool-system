-- ============================================================
-- TWENDA KUMOSI - Sistema de Caronas
-- Script SQL - Modelagem Profissional
-- Versão: 1.0.0
-- ============================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+00:00";
SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS `twenda_kumosi`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `twenda_kumosi`;

-- ============================================================
-- TABELA: users
-- ============================================================
CREATE TABLE `users` (
  `id`                          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `uuid`                        CHAR(36) NOT NULL,
  `name`                        VARCHAR(100) NOT NULL,
  `email`                       VARCHAR(180) NOT NULL,
  `phone`                       VARCHAR(20) DEFAULT NULL,
  `password_hash`               VARCHAR(255) NOT NULL,
  `role`                        ENUM('admin','driver','passenger') NOT NULL DEFAULT 'passenger',
  `avatar`                      VARCHAR(255) DEFAULT NULL,
  `gender`                      ENUM('male','female','other') DEFAULT NULL,
  `date_of_birth`               DATE DEFAULT NULL,
  `bio`                         TEXT DEFAULT NULL,
  `language`                    ENUM('pt','en') NOT NULL DEFAULT 'pt',
  `theme`                       ENUM('light','dark') NOT NULL DEFAULT 'light',
  -- Email verification
  `email_verified`              TINYINT(1) NOT NULL DEFAULT 0,
  `email_verification_token`    VARCHAR(255) DEFAULT NULL,
  `email_verified_at`           DATETIME DEFAULT NULL,
  `verification_expires_at`     DATETIME DEFAULT NULL,
  `phone_verified`              TINYINT(1) NOT NULL DEFAULT 0,
  `phone_verified_at`           DATETIME DEFAULT NULL,
  `identity_verified`           TINYINT(1) NOT NULL DEFAULT 0,
  `identity_verified_at`        DATETIME DEFAULT NULL,
  `terms_accepted_at`           DATETIME DEFAULT NULL,
  -- Account status
  `is_active`                   TINYINT(1) NOT NULL DEFAULT 1,
  `is_blocked`                  TINYINT(1) NOT NULL DEFAULT 0,
  `blocked_reason`              TEXT DEFAULT NULL,
  `blocked_at`                  DATETIME DEFAULT NULL,
  -- Driver-specific
  `car_model`                   VARCHAR(100) DEFAULT NULL,
  `car_plate`                   VARCHAR(20) DEFAULT NULL,
  `car_color`                   VARCHAR(50) DEFAULT NULL,
  `car_year`                    YEAR DEFAULT NULL,
  `driver_license`              VARCHAR(50) DEFAULT NULL,
  -- Stats
  `total_trips`                 INT UNSIGNED NOT NULL DEFAULT 0,
  `total_earnings`              DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `average_rating`              DECIMAL(3,2) NOT NULL DEFAULT 0.00,
  `total_ratings`               INT UNSIGNED NOT NULL DEFAULT 0,
  `cancellation_count`          INT UNSIGNED NOT NULL DEFAULT 0,
  `cancellation_rate`           DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  -- Tokens
  `refresh_token`               VARCHAR(512) DEFAULT NULL,
  `refresh_token_expires_at`    DATETIME DEFAULT NULL,
  `password_reset_token`        VARCHAR(255) DEFAULT NULL,
  `password_reset_expires_at`   DATETIME DEFAULT NULL,
  -- Soft delete & timestamps
  `last_login_at`               DATETIME DEFAULT NULL,
  `last_seen_at`                DATETIME DEFAULT NULL,
  `deleted_at`                  DATETIME DEFAULT NULL,
  `created_at`                  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`                  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_uuid`  (`uuid`),
  UNIQUE KEY `uq_users_email` (`email`),
  UNIQUE KEY `uq_users_phone` (`phone`),
  INDEX `idx_users_role`       (`role`),
  INDEX `idx_users_is_active`  (`is_active`),
  INDEX `idx_users_is_blocked` (`is_blocked`),
  INDEX `idx_users_last_seen_at` (`last_seen_at`),
  INDEX `idx_users_deleted_at` (`deleted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABELA: trips
-- ============================================================
CREATE TABLE `trips` (
  `id`                  INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `uuid`                CHAR(36) NOT NULL,
  `driver_id`           INT UNSIGNED NOT NULL,
  -- Origin
  `origin_address`      VARCHAR(255) NOT NULL,
  `origin_city`         VARCHAR(100) NOT NULL,
  `origin_lat`          DECIMAL(10,8) DEFAULT NULL,
  `origin_lng`          DECIMAL(11,8) DEFAULT NULL,
  -- Destination
  `dest_address`        VARCHAR(255) NOT NULL,
  `dest_city`           VARCHAR(100) NOT NULL,
  `dest_lat`            DECIMAL(10,8) DEFAULT NULL,
  `dest_lng`            DECIMAL(11,8) DEFAULT NULL,
  -- Trip info
  `departure_date`      DATE NOT NULL,
  `departure_time`      TIME NOT NULL,
  `price_per_seat`      DECIMAL(8,2) NOT NULL,
  `total_seats`         TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `available_seats`     TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `distance_km`         DECIMAL(8,2) DEFAULT NULL,
  `duration_minutes`    INT UNSIGNED DEFAULT NULL,
  `description`         TEXT DEFAULT NULL,
  `luggage_allowed`     TINYINT(1) NOT NULL DEFAULT 1,
  `pets_allowed`        TINYINT(1) NOT NULL DEFAULT 0,
  `smoking_allowed`     TINYINT(1) NOT NULL DEFAULT 0,
  `pickup_points`       JSON DEFAULT NULL,
  `dropoff_points`      JSON DEFAULT NULL,
  `stops`               JSON DEFAULT NULL,
  `conversation_preference` ENUM('quiet','chatty','flexible') NOT NULL DEFAULT 'flexible',
  `air_conditioning`    TINYINT(1) NOT NULL DEFAULT 0,
  `music_allowed`       TINYINT(1) NOT NULL DEFAULT 0,
  `booking_mode`        ENUM('manual','automatic') NOT NULL DEFAULT 'manual',
  -- Status
  `status`              ENUM('scheduled','in_progress','completed','cancelled') NOT NULL DEFAULT 'scheduled',
  `cancelled_reason`    TEXT DEFAULT NULL,
  `cancelled_at`        DATETIME DEFAULT NULL,
  -- Soft delete & timestamps
  `deleted_at`          DATETIME DEFAULT NULL,
  `created_at`          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_trips_uuid`          (`uuid`),
  INDEX `idx_trips_driver_id`         (`driver_id`),
  INDEX `idx_trips_status`            (`status`),
  INDEX `idx_trips_departure_date`    (`departure_date`),
  INDEX `idx_trips_origin_city`       (`origin_city`),
  INDEX `idx_trips_dest_city`         (`dest_city`),
  INDEX `idx_trips_deleted_at`        (`deleted_at`),
  UNIQUE KEY `uq_trip_driver_route_time` (`driver_id`, `origin_city`, `dest_city`, `departure_date`, `departure_time`, `deleted_at`),
  CONSTRAINT `fk_trips_driver` FOREIGN KEY (`driver_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABELA: bookings
-- ============================================================
CREATE TABLE `bookings` (
  `id`              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `uuid`            CHAR(36) NOT NULL,
  `trip_id`         INT UNSIGNED NOT NULL,
  `passenger_id`    INT UNSIGNED NOT NULL,
  `seats_booked`    TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `total_price`     DECIMAL(8,2) NOT NULL,
  `status`          ENUM('pending','accepted','rejected','cancelled','completed','expired') NOT NULL DEFAULT 'pending',
  `message`         TEXT DEFAULT NULL,
  `cancelled_at`    DATETIME DEFAULT NULL,
  `cancelled_by`    ENUM('passenger','driver','admin') DEFAULT NULL,
  `cancel_reason`   TEXT DEFAULT NULL,
  `created_at`      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_bookings_uuid`           (`uuid`),
  UNIQUE KEY `uq_booking_trip_passenger`  (`trip_id`, `passenger_id`),
  INDEX `idx_bookings_trip_id`            (`trip_id`),
  INDEX `idx_bookings_passenger_id`       (`passenger_id`),
  INDEX `idx_bookings_status`             (`status`),
  CONSTRAINT `fk_bookings_trip`       FOREIGN KEY (`trip_id`)      REFERENCES `trips`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_bookings_passenger`  FOREIGN KEY (`passenger_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABELA: payments
-- ============================================================
CREATE TABLE `payments` (
  `id`              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `uuid`            CHAR(36) NOT NULL,
  `booking_id`      INT UNSIGNED NOT NULL,
  `payer_id`        INT UNSIGNED NOT NULL,
  `receiver_id`     INT UNSIGNED NOT NULL,
  `amount`          DECIMAL(8,2) NOT NULL,
  `currency`        VARCHAR(5) NOT NULL DEFAULT 'AOA',
  `method`          ENUM('cash','transfer','wallet') NOT NULL DEFAULT 'cash',
  `status`          ENUM('pending','completed','refunded','failed') NOT NULL DEFAULT 'pending',
  `reference`       VARCHAR(100) DEFAULT NULL,
  `paid_at`         DATETIME DEFAULT NULL,
  `created_at`      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_payments_uuid`       (`uuid`),
  INDEX `idx_payments_booking_id`     (`booking_id`),
  INDEX `idx_payments_payer_id`       (`payer_id`),
  INDEX `idx_payments_receiver_id`    (`receiver_id`),
  INDEX `idx_payments_status`         (`status`),
  CONSTRAINT `fk_payments_booking`    FOREIGN KEY (`booking_id`)   REFERENCES `bookings`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_payments_payer`      FOREIGN KEY (`payer_id`)     REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_payments_receiver`   FOREIGN KEY (`receiver_id`)  REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABELA: ratings
-- ============================================================
CREATE TABLE `ratings` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `uuid`        CHAR(36) NOT NULL,
  `trip_id`     INT UNSIGNED NOT NULL,
  `rater_id`    INT UNSIGNED NOT NULL,
  `rated_id`    INT UNSIGNED NOT NULL,
  `score`       TINYINT UNSIGNED NOT NULL CHECK (`score` BETWEEN 1 AND 5),
  `comment`     TEXT DEFAULT NULL,
  `type`        ENUM('driver_to_passenger','passenger_to_driver') NOT NULL,
  `created_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_ratings_uuid`            (`uuid`),
  UNIQUE KEY `uq_rating_trip_rater_rated` (`trip_id`, `rater_id`, `rated_id`),
  INDEX `idx_ratings_rated_id`            (`rated_id`),
  INDEX `idx_ratings_rater_id`            (`rater_id`),
  CONSTRAINT `fk_ratings_trip`    FOREIGN KEY (`trip_id`)   REFERENCES `trips`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ratings_rater`   FOREIGN KEY (`rater_id`)  REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ratings_rated`   FOREIGN KEY (`rated_id`)  REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABELA: notifications
-- ============================================================
CREATE TABLE `notifications` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `uuid`        CHAR(36) NOT NULL,
  `user_id`     INT UNSIGNED NOT NULL,
  `type`        VARCHAR(60) NOT NULL,
  `title`       VARCHAR(150) NOT NULL,
  `message`     TEXT NOT NULL,
  `data`        JSON DEFAULT NULL,
  `read_at`     DATETIME DEFAULT NULL,
  `created_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_notifications_uuid`  (`uuid`),
  INDEX `idx_notifications_user_id`   (`user_id`),
  INDEX `idx_notifications_read_at`   (`read_at`),
  CONSTRAINT `fk_notifications_user`  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABELA: conversations
-- ============================================================
CREATE TABLE `conversations` (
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
  CONSTRAINT `fk_conversations_trip` FOREIGN KEY (`trip_id`) REFERENCES `trips`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_conversations_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_conversations_driver` FOREIGN KEY (`driver_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_conversations_passenger` FOREIGN KEY (`passenger_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABELA: chat_messages
-- ============================================================
CREATE TABLE `chat_messages` (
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

-- ============================================================
-- TABELA: activity_logs
-- ============================================================
CREATE TABLE `activity_logs` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id`     INT UNSIGNED DEFAULT NULL,
  `action`      VARCHAR(100) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `ip_address`  VARCHAR(45) DEFAULT NULL,
  `user_agent`  VARCHAR(255) DEFAULT NULL,
  `data`        JSON DEFAULT NULL,
  `created_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  INDEX `idx_logs_user_id`    (`user_id`),
  INDEX `idx_logs_action`     (`action`),
  INDEX `idx_logs_created_at` (`created_at`),
  CONSTRAINT `fk_logs_user`   FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABELA: rate_limits (para proteção de endpoints)
-- ============================================================
CREATE TABLE `rate_limits` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `identifier`  VARCHAR(100) NOT NULL,
  `action`      VARCHAR(60) NOT NULL,
  `attempts`    TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `expires_at`  DATETIME NOT NULL,
  `created_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_rate_limit_identifier_action` (`identifier`, `action`),
  INDEX `idx_rate_expires_at` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- ADMIN PADRÃO (Senha: Admin@2024)
-- ============================================================
INSERT INTO `users` (
  `uuid`, `name`, `email`, `password_hash`, `role`,
  `email_verified`, `email_verified_at`, `is_active`
) VALUES (
  UUID(),
  'Administrador',
  'admin@twenda.ao',
  '$2y$12$STzYVGMmtjQbJqfS91bHPujAX3WZQq5AAHQh2UyvABLmPtHF/wjXC',
  'admin',
  1,
  NOW(),
  1
);
