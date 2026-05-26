USE `twenda_kumosi`;

ALTER TABLE `bookings`
  MODIFY COLUMN `status` ENUM('pending','accepted','rejected','cancelled','completed','expired') NOT NULL DEFAULT 'pending';

UPDATE `trips` t
JOIN (
  SELECT b.trip_id, SUM(b.seats_booked) AS seats_to_release
  FROM `bookings` b
  JOIN `trips` t2 ON t2.id = b.trip_id
  WHERE b.status = 'pending'
    AND t2.created_at < DATE_SUB(NOW(), INTERVAL 1 DAY)
  GROUP BY b.trip_id
) expired ON expired.trip_id = t.id
SET t.available_seats = LEAST(t.total_seats, t.available_seats + expired.seats_to_release);

UPDATE `bookings` b
JOIN `trips` t ON t.id = b.trip_id
SET b.status = 'expired'
WHERE b.status = 'pending'
  AND t.created_at < DATE_SUB(NOW(), INTERVAL 1 DAY);
