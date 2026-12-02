import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { sqliteNowSeconds } from "../helpers";
import { clients } from "./client";

export const clientContacts = sqliteTable(
	"client_contacts",
	{
		id: text("id", { length: 26 }).primaryKey(),
		clientId: text("client_id", { length: 26 })
			.references(() => clients.id, { onDelete: "cascade" })
			.notNull(),
		name: text("name", { length: 150 }).notNull(),
		email: text("email", { length: 200 }),
		phoneNumber: text("phone_number", { length: 20 }),
		deactivatedAt: integer("deactivated_at", { mode: "timestamp" }),

		createdAt: integer("created_at", { mode: "timestamp" })
			.default(sqliteNowSeconds)
			.notNull(),

		updatedAt: integer("updated_at", { mode: "timestamp" })
			.default(sqliteNowSeconds)
			.$onUpdateFn(() => new Date())
			.notNull(),
	},
	(table) => [
		index("client_contacts_client_name_idx").on(table.clientId, table.name),
		index("client_contacts_client_created_idx").on(
			table.clientId,
			table.createdAt,
		),
		index("client_contacts_client_deactivated_idx").on(
			table.clientId,
			table.deactivatedAt,
		),
	],
);
