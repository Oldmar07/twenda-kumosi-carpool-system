ALTER TABLE `users`
  ADD COLUMN IF NOT EXISTS `email_verified` TINYINT(1) NOT NULL DEFAULT 0 AFTER `role`,
  ADD COLUMN IF NOT EXISTS `email_verification_token` VARCHAR(255) DEFAULT NULL AFTER `email_verified`,
  ADD COLUMN IF NOT EXISTS `verification_expires_at` DATETIME DEFAULT NULL AFTER `email_verification_token`,
  ADD COLUMN IF NOT EXISTS `email_verified_at` DATETIME DEFAULT NULL AFTER `verification_expires_at`,
  ADD COLUMN IF NOT EXISTS `password_reset_token` VARCHAR(255) DEFAULT NULL AFTER `refresh_token_expires_at`,
  ADD COLUMN IF NOT EXISTS `password_reset_expires_at` DATETIME DEFAULT NULL AFTER `password_reset_token`;

CREATE INDEX IF NOT EXISTS `idx_users_email_verification_token` ON `users` (`email_verification_token`);
CREATE INDEX IF NOT EXISTS `idx_users_password_reset_token` ON `users` (`password_reset_token`);
