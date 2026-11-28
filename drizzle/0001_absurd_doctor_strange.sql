CREATE TABLE `availability_responses` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`week` text NOT NULL,
	`nickname` text NOT NULL,
	`days` text NOT NULL,
	`notes` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
