import {
	type DatabaseClient,
	type DatabaseType,
	workspaceInvitations,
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
	gte,
	inArray,
	lt,
	or,
	type SQL,
} from "drizzle-orm";
import type {
	WorkspaceInvitationCursor,
	WorkspaceInvitationOrderBy,
} from "../paginated-workspace-invitations";
import {
	type InvitationRole,
	WorkspaceInvitation,
} from "./workspace-invitation.model";
import type { WorkspaceInvitationReadModel } from "./workspace-invitation.read-model";
import type { WorkspaceInvitationRepository } from "./workspace-invitation-repository";

export const workspaceInvitationDrizzleRepository = (
	db: DatabaseClient | DatabaseType,
): WorkspaceInvitationRepository => ({
	save: async (invitation: WorkspaceInvitation): Promise<void> => {
		await db.insert(workspaceInvitations).values({
			id: invitation.id,
			tokenHash: invitation.tokenHash,
			workspaceId: invitation.workspaceId,
			role: invitation.role,
			email: invitation.email,
			emailId: invitation.emailId,
			status: invitation.status,
			acceptedAt: invitation.acceptedAt,
			cancelledAt: invitation.cancelledAt,
			rejectedAt: invitation.rejectedAt,
			expirationDays: invitation.expirationDays,
			expiresAt: invitation.expiresAt,
			createdAt: invitation.createdAt,
		});
	},

	update: async (invitation: WorkspaceInvitation): Promise<void> => {
		await db
			.update(workspaceInvitations)
			.set({
				tokenHash: invitation.tokenHash,
				role: invitation.role,
				emailId: invitation.emailId,
				status: invitation.status,
				acceptedAt: invitation.acceptedAt,
				cancelledAt: invitation.cancelledAt,
				rejectedAt: invitation.rejectedAt,
				expiresAt: invitation.expiresAt,
				createdAt: invitation.createdAt,
			})
			.where(eq(workspaceInvitations.id, invitation.id));
	},

	updateIfPending: async (
		invitation: WorkspaceInvitation,
		options?: { requireNotExpiredAt?: Date },
	): Promise<boolean> => {
		const conditions = [
			eq(workspaceInvitations.id, invitation.id),
			eq(workspaceInvitations.status, "pending"),
		];

		if (options?.requireNotExpiredAt) {
			conditions.push(
				gt(workspaceInvitations.expiresAt, options.requireNotExpiredAt),
			);
		}

		const updated = await db
			.update(workspaceInvitations)
			.set({
				emailId: invitation.emailId,
				status: invitation.status,
				acceptedAt: invitation.acceptedAt,
				cancelledAt: invitation.cancelledAt,
				rejectedAt: invitation.rejectedAt,
				expiresAt: invitation.expiresAt,
			})
			.where(and(...conditions))
			.returning({ email: workspaceInvitations.email });

		return updated.length > 0;
	},

	findByTokenHash: async (
		tokenHash: string,
	): Promise<WorkspaceInvitation | null> => {
		const entity = await db.query.workspaceInvitations.findFirst({
			where: (invitations, { eq }) => eq(invitations.tokenHash, tokenHash),
		});

		if (!entity) return null;
		return toModel(entity);
	},

	findLatestNonAcceptedByEmailAndWorkspace: async (
		email: string,
		workspaceId: string,
	): Promise<WorkspaceInvitation | null> => {
		const [entity] = await db
			.select()
			.from(workspaceInvitations)
			.where(
				and(
					eq(workspaceInvitations.email, email.toLowerCase().trim()),
					eq(workspaceInvitations.workspaceId, workspaceId),
					inArray(workspaceInvitations.status, [
						"pending",
						"cancelled",
						"rejected",
					]),
				),
			)
			.orderBy(
				desc(workspaceInvitations.createdAt),
				desc(workspaceInvitations.id),
			)
			.limit(1);

		if (!entity) return null;
		return toModel(entity);
	},

	getAllPaginated: async ({
		workspaceId,
		createdAfter,
		limit,
		cursor,
		orderBy,
		direction,
	}: {
		workspaceId: string;
		createdAfter: Date;
		limit: number;
		cursor?: WorkspaceInvitationCursor;
		orderBy: WorkspaceInvitationOrderBy;
		direction: SortDirection;
	}): Promise<Pagination<WorkspaceInvitationReadModel>> => {
		const statuses: WorkspaceInvitationReadModel["status"][] = [
			"accepted",
			"pending",
			"rejected",
		];

		const baseConditions = [
			eq(workspaceInvitations.workspaceId, workspaceId),
			inArray(workspaceInvitations.status, statuses),
			gte(workspaceInvitations.createdAt, createdAfter),
		];

		const sortCondition = buildSortConditions();
		const conditions = sortCondition
			? and(...baseConditions, sortCondition)
			: and(...baseConditions);

		const entities = await db
			.select({
				tokenHash: workspaceInvitations.tokenHash,
				email: workspaceInvitations.email,
				role: workspaceInvitations.role,
				status: workspaceInvitations.status,
				createdAt: workspaceInvitations.createdAt,
			})
			.from(workspaceInvitations)
			.where(conditions)
			.orderBy(...buildOrderBy())
			.limit(limit + 1);

		const hasNextPage = entities.length > limit;
		const items = entities.slice(0, limit);
		const lastItem = items.at(-1);

		let nextCursor: string | null = null;

		if (hasNextPage && lastItem) {
			nextCursor = Cursor.encode<WorkspaceInvitationCursor>({
				workspaceId,
				id: lastItem.tokenHash,
				orderBy,
				direction,
				value: lastItem.createdAt.toISOString(),
			});
		}

		return {
			items: items.map((entity) => ({
				tokenHash: entity.tokenHash,
				email: entity.email,
				role: entity.role as InvitationRole,
				status: entity.status as WorkspaceInvitationReadModel["status"],
				issuedAt: entity.createdAt.toISOString(),
			})),
			cursor: nextCursor,
			hasNextPage,
		};

		function buildOrderBy(): SQL[] {
			return direction === "desc"
				? [
						desc(workspaceInvitations.createdAt),
						desc(workspaceInvitations.tokenHash),
					]
				: [
						asc(workspaceInvitations.createdAt),
						asc(workspaceInvitations.tokenHash),
					];
		}

		function buildSortConditions(): SQL | undefined {
			if (!cursor) return undefined;

			const value = new Date(cursor.value ?? 0);

			if (direction === "desc") {
				return or(
					lt(workspaceInvitations.createdAt, value),
					and(
						eq(workspaceInvitations.createdAt, value),
						lt(workspaceInvitations.tokenHash, cursor.id),
					),
				);
			}

			return or(
				gt(workspaceInvitations.createdAt, value),
				and(
					eq(workspaceInvitations.createdAt, value),
					gt(workspaceInvitations.tokenHash, cursor.id),
				),
			);
		}
	},

	transaction: async <R>(
		fn: (txRepo: WorkspaceInvitationRepository) => Promise<R>,
	): Promise<R> => {
		return await db.transaction(async (tx) => {
			const txRepo = workspaceInvitationDrizzleRepository(tx);
			return await fn(txRepo);
		});
	},
});

const toModel = (
	entity: typeof workspaceInvitations.$inferSelect,
): WorkspaceInvitation =>
	WorkspaceInvitation.reconstitute({
		id: entity.id,
		tokenHash: entity.tokenHash,
		workspaceId: entity.workspaceId,
		role: entity.role as InvitationRole,
		email: entity.email,
		emailId: entity.emailId,
		status: entity.status,
		acceptedAt: entity.acceptedAt,
		cancelledAt: entity.cancelledAt,
		rejectedAt: entity.rejectedAt,
		expiresAt: entity.expiresAt,
		createdAt: entity.createdAt,
		expirationDays: entity.expirationDays,
	});
