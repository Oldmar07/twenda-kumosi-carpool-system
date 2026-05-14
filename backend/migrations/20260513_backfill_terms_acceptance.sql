USE `twenda_kumosi`;

UPDATE `users`
SET `terms_accepted_at` = COALESCE(`created_at`, NOW())
WHERE `terms_accepted_at` IS NULL;
