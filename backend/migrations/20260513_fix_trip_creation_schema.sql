USE `twenda_kumosi`;

ALTER TABLE `trips`
  ADD COLUMN IF NOT EXISTS `pickup_points` JSON DEFAULT NULL AFTER `smoking_allowed`,
  ADD COLUMN IF NOT EXISTS `dropoff_points` JSON DEFAULT NULL AFTER `pickup_points`,
  ADD COLUMN IF NOT EXISTS `stops` JSON DEFAULT NULL AFTER `dropoff_points`,
  ADD COLUMN IF NOT EXISTS `conversation_preference` ENUM('quiet','chatty','flexible') NOT NULL DEFAULT 'flexible' AFTER `stops`,
  ADD COLUMN IF NOT EXISTS `air_conditioning` TINYINT(1) NOT NULL DEFAULT 0 AFTER `conversation_preference`,
  ADD COLUMN IF NOT EXISTS `music_allowed` TINYINT(1) NOT NULL DEFAULT 0 AFTER `air_conditioning`,
  ADD COLUMN IF NOT EXISTS `booking_mode` ENUM('manual','automatic') NOT NULL DEFAULT 'manual' AFTER `music_allowed`;
