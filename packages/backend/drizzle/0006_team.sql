CREATE TABLE `api_tokens` (
	`id` integer PRIMARY KEY NOT NULL,
	`user_id` integer NOT NULL,
	`name` text NOT NULL,
	`token_hash` text NOT NULL,
	`created_at` integer NOT NULL,
	`last_used_at` integer,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `api_tokens_token_hash_unique` ON `api_tokens` (`token_hash`);--> statement-breakpoint
CREATE INDEX `api_tokens_user_id` ON `api_tokens` (`user_id`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`id_hash` text PRIMARY KEY NOT NULL,
	`user_id` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `sessions_user_id` ON `sessions` (`user_id`);--> statement-breakpoint
CREATE TABLE `user_links` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`user_id` integer NOT NULL,
	`purpose` text NOT NULL,
	`expires_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "user_links_purpose" CHECK("user_links"."purpose" IN ('setup', 'invite', 'reset'))
);
--> statement-breakpoint
CREATE INDEX `user_links_user_id` ON `user_links` (`user_id`);--> statement-breakpoint
CREATE TABLE `user_budgets` (
	`project_id` integer NOT NULL,
	`user_id` integer NOT NULL,
	`seconds` integer NOT NULL,
	PRIMARY KEY(`project_id`, `user_id`),
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "user_budgets_seconds_positive" CHECK("user_budgets"."seconds" > 0)
);
--> statement-breakpoint
CREATE TABLE `user_rates` (
	`id` integer PRIMARY KEY NOT NULL,
	`project_id` integer NOT NULL,
	`user_id` integer NOT NULL,
	`task_id` integer,
	`hourly_rate_minor` integer NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`task_id`) REFERENCES `tasks`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "user_rates_rate_not_negative" CHECK("user_rates"."hourly_rate_minor" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_rates_unique` ON `user_rates` (`project_id`,`user_id`,ifnull(`task_id`, 0));--> statement-breakpoint
CREATE TABLE `assignments` (
	`user_id` integer NOT NULL,
	`project_id` integer NOT NULL,
	PRIMARY KEY(`user_id`, `project_id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `assignments_project_id` ON `assignments` (`project_id`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` integer PRIMARY KEY NOT NULL,
	`email` text,
	`name` text NOT NULL,
	`role` text NOT NULL,
	`password_hash` text,
	`language` text,
	`all_projects` integer DEFAULT true NOT NULL,
	`deactivated_at` integer,
	`created_at` integer NOT NULL,
	CONSTRAINT "users_name_not_blank" CHECK(length(trim("users"."name")) > 0),
	CONSTRAINT "users_role" CHECK("users"."role" IN ('admin', 'manager', 'member')),
	CONSTRAINT "users_language" CHECK("users"."language" IS NULL OR "users"."language" IN ('de', 'en'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (lower("email"));--> statement-breakpoint
INSERT INTO `users` (`id`, `email`, `name`, `role`, `password_hash`, `language`, `all_projects`, `deactivated_at`, `created_at`) VALUES (1, NULL, 'Admin', 'admin', NULL, NULL, 1, NULL, unixepoch());--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
DROP INDEX `time_entries_single_running`;--> statement-breakpoint
CREATE TABLE `__new_time_entries` (
	`id` integer PRIMARY KEY NOT NULL,
	`user_id` integer NOT NULL,
	`project_id` integer NOT NULL,
	`task_id` integer,
	`date` text NOT NULL,
	`duration_seconds` integer NOT NULL,
	`running_since` integer,
	`description` text,
	`hourly_rate_minor` integer NOT NULL,
	`hourly_rate_overridden` integer DEFAULT false NOT NULL,
	`invoice_item_id` integer,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`task_id`) REFERENCES `tasks`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`invoice_item_id`) REFERENCES `invoice_items`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "time_entries_duration_not_negative" CHECK("duration_seconds" >= 0),
	CONSTRAINT "time_entries_rate_not_negative" CHECK("hourly_rate_minor" >= 0)
);
--> statement-breakpoint
INSERT INTO `__new_time_entries`(`id`, `user_id`, `project_id`, `task_id`, `date`, `duration_seconds`, `running_since`, `description`, `hourly_rate_minor`, `hourly_rate_overridden`, `invoice_item_id`) SELECT `id`, 1, `project_id`, `task_id`, `date`, `duration_seconds`, `running_since`, `description`, `hourly_rate_minor`, `hourly_rate_overridden`, `invoice_item_id` FROM `time_entries`;--> statement-breakpoint
DROP TABLE `time_entries`;--> statement-breakpoint
ALTER TABLE `__new_time_entries` RENAME TO `time_entries`;--> statement-breakpoint
CREATE INDEX `time_entries_date` ON `time_entries` (`date`);--> statement-breakpoint
CREATE INDEX `time_entries_user_id` ON `time_entries` (`user_id`);--> statement-breakpoint
CREATE INDEX `time_entries_project_id` ON `time_entries` (`project_id`);--> statement-breakpoint
CREATE INDEX `time_entries_task_id` ON `time_entries` (`task_id`);--> statement-breakpoint
CREATE INDEX `time_entries_invoice_item_id` ON `time_entries` (`invoice_item_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `time_entries_single_running` ON `time_entries` (`user_id`) WHERE running_since IS NOT NULL;--> statement-breakpoint
CREATE TABLE `__new_expenses` (
	`id` integer PRIMARY KEY NOT NULL,
	`user_id` integer NOT NULL,
	`project_id` integer NOT NULL,
	`date` text NOT NULL,
	`amount_minor` integer NOT NULL,
	`description` text NOT NULL,
	`billable` integer NOT NULL,
	`invoice_item_id` integer,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`invoice_item_id`) REFERENCES `invoice_items`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "expenses_amount_positive" CHECK("amount_minor" > 0),
	CONSTRAINT "expenses_description_not_blank" CHECK(length(trim("description")) > 0)
);
--> statement-breakpoint
INSERT INTO `__new_expenses`(`id`, `user_id`, `project_id`, `date`, `amount_minor`, `description`, `billable`, `invoice_item_id`) SELECT `id`, 1, `project_id`, `date`, `amount_minor`, `description`, `billable`, `invoice_item_id` FROM `expenses`;--> statement-breakpoint
DROP TABLE `expenses`;--> statement-breakpoint
ALTER TABLE `__new_expenses` RENAME TO `expenses`;--> statement-breakpoint
CREATE INDEX `expenses_date` ON `expenses` (`date`);--> statement-breakpoint
CREATE INDEX `expenses_user_id` ON `expenses` (`user_id`);--> statement-breakpoint
CREATE INDEX `expenses_project_id` ON `expenses` (`project_id`);--> statement-breakpoint
CREATE INDEX `expenses_invoice_item_id` ON `expenses` (`invoice_item_id`);--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
ALTER TABLE `projects` ADD `user_budget_monthly` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `settings` ADD `members_see_amounts` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `settings` ADD `members_see_budget` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `settings` ADD `members_see_project_report` integer DEFAULT false NOT NULL;