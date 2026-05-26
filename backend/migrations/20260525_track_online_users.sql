USE `twenda_kumosi`;

ALTER TABLE `users`
  ADD COLUMN IF NOT EXISTS `last_seen_at` DATETIME DEFAULT NULL AFTER `last_login_at`,
  ADD INDEX IF NOT EXISTS `idx_users_last_seen_at` (`last_seen_at`);
