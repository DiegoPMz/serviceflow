CREATE TABLE `client_contacts` (
	`id` text(26) PRIMARY KEY NOT NULL,
	`client_id` text(26) NOT NULL,
	`name` text(150) NOT NULL,
	`email` text(200),
	`phone_number` text(20),
	`deactivated_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
DROP INDEX "workspace_activities_workspace_date_idx";--> statement-breakpoint
DROP INDEX "clients_workspace_name_idx";--> statement-breakpoint
DROP INDEX "client_email_workspace_idx";--> statement-breakpoint
DROP INDEX "client_phone_workspace_idx";--> statement-breakpoint
DROP INDEX "device_components_device_id_idx";--> statement-breakpoint
DROP INDEX "device_components_device_part_idx";--> statement-breakpoint
DROP INDEX "devices_client_id_idx";--> statement-breakpoint
DROP INDEX "devices_workspace_id_idx";--> statement-breakpoint
DROP INDEX "devices_workspace_serial_unique_idx";--> statement-breakpoint
DROP INDEX "orders_folio_unique";--> statement-breakpoint
DROP INDEX "orders_workspace_id_idx";--> statement-breakpoint
DROP INDEX "orders_client_id_idx";--> statement-breakpoint
DROP INDEX "orders_user_id_idx";--> statement-breakpoint
DROP INDEX "orders_device_id_idx";--> statement-breakpoint
DROP INDEX "orders_workspace_date_idx";--> statement-breakpoint
DROP INDEX "orders_workspace_status_idx";--> statement-breakpoint
DROP INDEX "users_phone_unique";--> statement-breakpoint
DROP INDEX "users_external_id_unique";--> statement-breakpoint
DROP INDEX "users_email_unique_idx";--> statement-breakpoint
DROP INDEX "users_name_idx";--> statement-breakpoint
DROP INDEX "invitation_workspace_idx";--> statement-breakpoint
DROP INDEX "invitation_token_unique_idx";--> statement-breakpoint
DROP INDEX "member_workspace_idx";--> statement-breakpoint
DROP INDEX "member_workspace_joined_idx";--> statement-breakpoint
DROP INDEX "member_user_idx";--> statement-breakpoint
DROP INDEX "workspaces_name_idx";--> statement-breakpoint
DROP INDEX "workspaces_prefix_unique_idx";--> statement-breakpoint
ALTER TABLE `clients` ALTER COLUMN "phone_number" TO "phone_number" text(20);--> statement-breakpoint
ALTER TABLE `clients` ALTER COLUMN "email" TO "email" text(200);--> statement-breakpoint
ALTER TABLE `orders` ALTER COLUMN "client_email_snapshot" TO "client_email_snapshot" text(250);--> statement-breakpoint
ALTER TABLE `orders` ALTER COLUMN "client_phone_snapshot" TO "client_phone_snapshot" text(15);--> statement-breakpoint
ALTER TABLE `orders` ADD `client_contact_id` text(26) REFERENCES client_contacts(id);--> statement-breakpoint
ALTER TABLE `orders` ADD `client_contact_name_snapshot` text(200);--> statement-breakpoint
ALTER TABLE `orders` ADD `client_contact_email_snapshot` text(250);--> statement-breakpoint
ALTER TABLE `orders` ADD `client_contact_phone_snapshot` text(20);--> statement-breakpoint
CREATE INDEX `client_contacts_client_name_idx` ON `client_contacts` (`client_id`,`name`);--> statement-breakpoint
CREATE INDEX `client_contacts_client_created_idx` ON `client_contacts` (`client_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `client_contacts_client_deactivated_idx` ON `client_contacts` (`client_id`,`deactivated_at`);--> statement-breakpoint
CREATE INDEX `workspace_activities_workspace_date_idx` ON `workspace_activities` (`workspace_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `clients_workspace_name_idx` ON `clients` (`workspace_id`,`name`);--> statement-breakpoint
CREATE UNIQUE INDEX `client_email_workspace_idx` ON `clients` (`email`,`workspace_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `client_phone_workspace_idx` ON `clients` (`phone_number`,`workspace_id`);--> statement-breakpoint
CREATE INDEX `device_components_device_id_idx` ON `device_components` (`device_id`);--> statement-breakpoint
CREATE INDEX `device_components_device_part_idx` ON `device_components` (`device_id`,`part_number`);--> statement-breakpoint
CREATE INDEX `devices_client_id_idx` ON `devices` (`client_id`);--> statement-breakpoint
CREATE INDEX `devices_workspace_id_idx` ON `devices` (`workspace_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `devices_workspace_serial_unique_idx` ON `devices` (`workspace_id`,`serial_number`);--> statement-breakpoint
CREATE UNIQUE INDEX `orders_folio_unique` ON `orders` (`folio`);--> statement-breakpoint
CREATE INDEX `orders_workspace_id_idx` ON `orders` (`workspace_id`);--> statement-breakpoint
CREATE INDEX `orders_client_id_idx` ON `orders` (`client_id`);--> statement-breakpoint
CREATE INDEX `orders_client_contact_id_idx` ON `orders` (`client_contact_id`);--> statement-breakpoint
CREATE INDEX `orders_user_id_idx` ON `orders` (`user_id`);--> statement-breakpoint
CREATE INDEX `orders_device_id_idx` ON `orders` (`device_id`);--> statement-breakpoint
CREATE INDEX `orders_workspace_date_idx` ON `orders` (`workspace_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `orders_workspace_status_idx` ON `orders` (`workspace_id`,`status`);--> statement-breakpoint
CREATE UNIQUE INDEX `users_phone_unique` ON `users` (`phone`);--> statement-breakpoint
CREATE UNIQUE INDEX `users_external_id_unique` ON `users` (`external_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique_idx` ON `users` (`email`);--> statement-breakpoint
CREATE INDEX `users_name_idx` ON `users` (`name`);--> statement-breakpoint
CREATE INDEX `invitation_workspace_idx` ON `workspace_invitations` (`workspace_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `invitation_token_unique_idx` ON `workspace_invitations` (`token`);--> statement-breakpoint
CREATE INDEX `member_workspace_idx` ON `workspace_members` (`workspace_id`);--> statement-breakpoint
CREATE INDEX `member_workspace_joined_idx` ON `workspace_members` (`workspace_id`,`joined_at`,`user_id`);--> statement-breakpoint
CREATE INDEX `member_user_idx` ON `workspace_members` (`user_id`);--> statement-breakpoint
CREATE INDEX `workspaces_name_idx` ON `workspaces` (`name`);--> statement-breakpoint
CREATE UNIQUE INDEX `workspaces_prefix_unique_idx` ON `workspaces` (`prefix`);
