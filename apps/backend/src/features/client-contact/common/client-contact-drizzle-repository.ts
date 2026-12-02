import {
	clientContacts,
	clients,
	type DatabaseClient,
	type DatabaseType,
} from "@serviceflow/backend/shared/database";
import {
	Cursor,
	type Pagination,
	type SortDirection,
} from "@serviceflow/backend/shared/pagination";
import {
	and,
	asc,
	desc,
	eq,
	gt,
	isNull,
	like,
	lt,
	or,
	type SQL,
} from "drizzle-orm";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";
import type {
	ClientContactCursor,
	ClientContactOrderBy,
} from "../paginated-client-contacts";
import { ClientContact } from "./client-contact.model";
import type { ClientContactReadModel } from "./client-contact.read-model";
import type { ClientContactRepository } from "./client-contact-repository";

interface ClientContactRow {
	id: string;
	clientId: string;
	name: string;
	email: string | null;
	phoneNumber: string | null;
	createdAt: Date;
	updatedAt: Date;
}

const toReadModel = (row: ClientContactRow): ClientContactReadModel => ({
	id: row.id,
	clientId: row.clientId,
	name: row.name,
	email: row.email,
	phoneNumber: row.phoneNumber,
	createdAt: row.createdAt.toISOString(),
	updatedAt: row.updatedAt.toISOString(),
});

export const clientContactDrizzleRepository = (
	db: DatabaseClient | DatabaseType,
): ClientContactRepository => ({
	save: async (model: ClientContact): Promise<void> => {
		await db.insert(clientContacts).values({
			id: model.id,
			clientId: model.clientId,
			name: model.name,
			email: model.email,
			phoneNumber: model.phoneNumber,
			deactivatedAt: model.deactivatedAt,
			createdAt: model.createdAt,
			updatedAt: model.updatedAt,
		});
	},

	update: async (model: ClientContact): Promise<void> => {
		await db
			.update(clientContacts)
			.set({
				name: model.name,
				email: model.email,
				phoneNumber: model.phoneNumber,
				deactivatedAt: model.deactivatedAt,
				updatedAt: model.updatedAt,
			})
			.where(eq(clientContacts.id, model.id));
	},

	getByIds: async (
		contactId: string,
		clientId: string,
		workspaceId: string,
	): Promise<ClientContact | null> => {
		const [row] = await db
			.select({
				id: clientContacts.id,
				clientId: clientContacts.clientId,
				name: clientContacts.name,
				email: clientContacts.email,
				phoneNumber: clientContacts.phoneNumber,
				deactivatedAt: clientContacts.deactivatedAt,
				createdAt: clientContacts.createdAt,
				updatedAt: clientContacts.updatedAt,
			})
			.from(clientContacts)
			.innerJoin(clients, eq(clientContacts.clientId, clients.id))
			.where(
				and(
					eq(clientContacts.id, contactId),
					eq(clientContacts.clientId, clientId),
					eq(clients.workspaceId, workspaceId),
					isNull(clientContacts.deactivatedAt),
				),
			)
			.limit(1);

		if (!row) return null;

		return ClientContact.reconstitute(row);
	},

	getAllPaginated: async ({
		limit,
		cursor,
		orderBy,
		direction,
		search,
		clientId,
		workspaceId,
	}: {
		limit: number;
		cursor?: ClientContactCursor;
		orderBy: ClientContactOrderBy;
		direction: SortDirection;
		search?: string;
		clientId: string;
		workspaceId: string;
	}): Promise<Pagination<ClientContactReadModel>> => {
		const orderByMapper: Record<ClientContactOrderBy, SQLiteColumn> = {
			id: clientContacts.id,
			name: clientContacts.name,
			createdAt: clientContacts.createdAt,
		};

		const valueMapper: Record<
			ClientContactOrderBy,
			(contact: ClientContactReadModel) => string | number
		> = {
			id: (contact) => contact.id,
			name: (contact) => contact.name,
			createdAt: (contact) => new Date(contact.createdAt).getTime(),
		};

		const dbField = orderByMapper[orderBy];

		const searchCondition = search
			? or(
					like(clientContacts.name, `%${search}%`),
					like(clientContacts.email, `%${search}%`),
					like(clientContacts.phoneNumber, `%${search}%`),
				)
			: undefined;

		const sortCondition = buildSortConditions();

		const rows: ClientContactRow[] = await db
			.select({
				id: clientContacts.id,
				clientId: clientContacts.clientId,
				name: clientContacts.name,
				email: clientContacts.email,
				phoneNumber: clientContacts.phoneNumber,
				createdAt: clientContacts.createdAt,
				updatedAt: clientContacts.updatedAt,
			})
			.from(clientContacts)
			.innerJoin(clients, eq(clientContacts.clientId, clients.id))
			.where(
				and(
					eq(clients.workspaceId, workspaceId),
					eq(clientContacts.clientId, clientId),
					isNull(clientContacts.deactivatedAt),
					searchCondition,
					sortCondition,
				),
			)
			.orderBy(...buildOrderBy())
			.limit(limit + 1);

		const hasNextPage = rows.length > limit;
		const items = rows.slice(0, limit).map(toReadModel);
		const lastItem = items.at(-1);

		let nextCursor: string | null = null;

		if (hasNextPage && lastItem) {
			nextCursor = Cursor.encode<ClientContactCursor>({
				id: lastItem.id,
				orderBy,
				direction,
				value: valueMapper[orderBy](lastItem),
			});
		}

		return {
			items,
			cursor: nextCursor,
			hasNextPage,
		};

		function buildOrderBy(): SQL[] {
			return direction === "desc"
				? [desc(dbField), desc(clientContacts.id)]
				: [asc(dbField), asc(clientContacts.id)];
		}

		function buildSortConditions(): SQL | undefined {
			if (!cursor) return undefined;

			const value =
				orderBy === "createdAt"
					? new Date(cursor.value as number)
					: cursor.value;

			if (direction === "desc") {
				return or(
					lt(dbField, value),
					and(eq(dbField, value), lt(clientContacts.id, cursor.id)),
				);
			}

			return or(
				gt(dbField, value),
				and(eq(dbField, value), gt(clientContacts.id, cursor.id)),
			);
		}
	},
});
