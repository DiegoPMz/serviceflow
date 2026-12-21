PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_workspace_invitations` (
	`id` text(26) PRIMARY KEY NOT NULL,
	`token_hash` text(64) NOT NULL,
	`workspace_id` text(26) NOT NULL,
	`role` text DEFAULT 'viewer' NOT NULL,
	`email` text NOT NULL,
	`email_id` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`accepted_at` integer,
	`cancelled_at` integer,
	`rejected_at` integer,
	`expiration_days` integer DEFAULT 7 NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_workspace_invitations`("id", "token_hash", "workspace_id", "role", "email", "email_id", "status", "accepted_at", "cancelled_at", "rejected_at", "expiration_days", "expires_at", "created_at") SELECT substr("token_hash", 1, 26), "token_hash", "workspace_id", "role", "email", "email_id", "status", "accepted_at", "cancelled_at", "rejected_at", "expiration_days", "expires_at", "created_at" FROM `workspace_invitations`;--> statement-breakpoint
DROP TABLE `workspace_invitations`;--> statement-breakpoint
ALTER TABLE `__new_workspace_invitations` RENAME TO `workspace_invitations`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `invitation_workspace_idx` ON `workspace_invitations` (`workspace_id`);--> statement-breakpoint
CREATE INDEX `invitation_workspace_email_idx` ON `workspace_invitations` (`workspace_id`,`email`,`created_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `invitation_token_hash_unique_idx` ON `workspace_invitations` (`token_hash`);