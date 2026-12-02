import {
	ORDER_SERVICE_TYPES_ARRAY,
	ORDER_STATUSES_ARRAY,
} from "@serviceflow/backend/features/order/common/order.model";
import { relations } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { sqliteNowSeconds } from "../helpers";
import { clients } from "./client";
import { clientContacts } from "./client-contact";
import { deviceComponents, devices } from "./device";
import { workspaces } from "./workspace";

export const orders = sqliteTable(
	"orders",
	{
		id: text("id", { length: 26 }).primaryKey(),
		folio: text("folio").notNull().unique(),

		workspaceId: text("workspace_id", { length: 26 })
			.references(() => workspaces.id, { onDelete: "cascade" })
			.notNull(),

		clientId: text("client_id", { length: 26 })
			.references(() => clients.id, { onDelete: "restrict" })
			.notNull(),

		clientContactId: text("client_contact_id", { length: 26 }).references(
			() => clientContacts.id,
			{ onDelete: "restrict" },
		),

		deviceId: text("device_id", { length: 26 })
			.references(() => devices.id, { onDelete: "restrict" })
			.notNull(),

		userId: text("user_id", { length: 26 }).notNull(),

		clientNameSnapshot: text("client_name_snapshot", { length: 200 }).notNull(),
		clientEmailSnapshot: text("client_email_snapshot", {
			length: 250,
		}),
		clientPhoneSnapshot: text("client_phone_snapshot", {
			length: 15,
		}),
		clientLocationSnapshot: text("client_location_snapshot").notNull(),

		clientContactNameSnapshot: text("client_contact_name_snapshot", {
			length: 200,
		}),
		clientContactEmailSnapshot: text("client_contact_email_snapshot", {
			length: 250,
		}),
		clientContactPhoneSnapshot: text("client_contact_phone_snapshot", {
			length: 20,
		}),

		deviceBrandSnapshot: text("device_brand_snapshot", {
			length: 50,
		}).notNull(),
		deviceModelSnapshot: text("device_model_snapshot", {
			length: 100,
		}).notNull(),
		deviceSerialNumberSnapshot: text("device_serial_number_snapshot", {
			length: 200,
		}).notNull(),

		userNameSnapshot: text("user_name_snapshot", {
			length: 200,
		}).notNull(),

		documentKey: text("document_key"),
		status: text("status", { enum: ORDER_STATUSES_ARRAY })
			.default("pendiente")
			.notNull(),
		observations: text("observations").notNull(),
		serviceType: text("service_type", {
			enum: ORDER_SERVICE_TYPES_ARRAY,
		}).notNull(),

		createdAt: integer("created_at", { mode: "timestamp" })
			.default(sqliteNowSeconds)
			.notNull(),
		updatedAt: integer("updated_at", { mode: "timestamp" })
			.default(sqliteNowSeconds)
			.$onUpdateFn(() => new Date())
			.notNull(),
	},
	(table) => [
		index("orders_workspace_id_idx").on(table.workspaceId),
		index("orders_client_id_idx").on(table.clientId),
		index("orders_client_contact_id_idx").on(table.clientContactId),
		index("orders_user_id_idx").on(table.userId),
		index("orders_device_id_idx").on(table.deviceId),
		index("orders_workspace_date_idx").on(table.workspaceId, table.createdAt),
		index("orders_workspace_status_idx").on(table.workspaceId, table.status),
	],
);

export const orderComponents = sqliteTable("order_components", {
	id: text("id", { length: 26 }).primaryKey(),

	orderId: text("order_id")
		.notNull()
		.references(() => orders.id, { onDelete: "cascade" }),

	deviceComponentId: text("device_component_id")
		.notNull()
		.references(() => deviceComponents.id, { onDelete: "restrict" }),

	quantity: integer("quantity").notNull().default(1),

	componentNameSnapshot: text("component_name_snapshot").notNull(),
	partNumberSnapshot: text("part_number_snapshot").notNull(),
	typeSnapshot: text("type", {
		enum: ["supply", "replacement_part", "other"],
	}).notNull(),

	createdAt: integer("created_at", { mode: "timestamp" })
		.default(sqliteNowSeconds)
		.notNull(),
});

export const ordersRelations = relations(orders, ({ many }) => ({
	orderComponents: many(orderComponents),
}));

export const orderComponentsRelations = relations(
	orderComponents,
	({ one }) => ({
		order: one(orders, {
			fields: [orderComponents.orderId],
			references: [orders.id],
		}),
	}),
);
