CREATE TABLE `guests` (
	`hash` text PRIMARY KEY NOT NULL,
	`id` text NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `guests_id_unique` ON `guests` (`id`);