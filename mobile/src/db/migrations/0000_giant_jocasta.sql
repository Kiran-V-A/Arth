CREATE TABLE `bills` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`amount_paise` integer NOT NULL,
	`due_date` text NOT NULL,
	`recurrence` text DEFAULT 'monthly' NOT NULL,
	`reserved_paise` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'unpaid' NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	`synced` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`language` text DEFAULT 'en' NOT NULL,
	`emergency_goal_paise` integer DEFAULT 200000 NOT NULL,
	`lookahead_days` integer DEFAULT 14 NOT NULL,
	`app_lock` integer DEFAULT 0 NOT NULL,
	`onboarding_done` integer DEFAULT 0 NOT NULL,
	`mic_consent` integer DEFAULT 0 NOT NULL,
	`sms_consent` integer DEFAULT 0 NOT NULL,
	`last_synced_at` text
);
--> statement-breakpoint
CREATE TABLE `transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`amount_paise` integer NOT NULL,
	`category` text NOT NULL,
	`payment_mode` text NOT NULL,
	`note` text,
	`source` text DEFAULT 'manual' NOT NULL,
	`occurred_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	`synced` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`phone` text NOT NULL,
	`name` text DEFAULT '' NOT NULL,
	`occupation` text DEFAULT 'delivery_rider' NOT NULL,
	`payout_frequency` text DEFAULT 'weekly' NOT NULL,
	`language` text DEFAULT 'en' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `wallets` (
	`id` text PRIMARY KEY NOT NULL,
	`balance_paise` integer DEFAULT 0 NOT NULL,
	`updated_at` text NOT NULL
);
