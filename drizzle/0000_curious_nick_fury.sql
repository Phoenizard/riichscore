CREATE TABLE `matches` (
	`id` text PRIMARY KEY NOT NULL,
	`date` text NOT NULL,
	`mode` integer NOT NULL,
	`players` text NOT NULL,
	`seats_known` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL
);
