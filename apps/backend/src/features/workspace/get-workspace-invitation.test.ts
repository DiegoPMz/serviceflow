import { describe, expect, test } from "bun:test";
import type { DatabaseClient } from "@serviceflow/backend/shared/database";
import { seedUser } from "@serviceflow/backend/shared/database/seeds/user.seeds";
import {
	addMember,
	seedExpiredWorkspaceInvitation,
	seedWorkspace,
	seedWorkspaceInvitation,
} from "@serviceflow/backend/shared/database/seeds/workspace.seeds";
import type { PublicAssetStorage } from "@serviceflow/backend/shared/object-storage/storage-service";
import { runTestInTransaction } from "@serviceflow/backend/shared/tests";
import { USER_ERROR_CODES } from "@serviceflow/error-codes";
import { ulid } from "ulidx";
import { userDrizzleRepository } from "../user/common/user-drizzle-repository";
import { workspaceDrizzleRepository } from "./common/workspace-drizzle-repository";
import { workspaceInvitationErrors } from "./common/workspace-invitation.errors";
import { workspaceInvitationDrizzleRepository } from "./common/workspace-invitation-drizzle-repository";
import { getWorkspaceInvitationHandler } from "./get-workspace-invitation";

const inviteEmail = (prefix: string) => `${prefix}-${ulid()}@example.com`;

const publicAssetStorage: PublicAssetStorage = {
	getPublicUrl: (key: string) => `https://cdn.test/${key}`,
} as PublicAssetStorage;

const seedWorkspaceWithOwner = async (
	tx: DatabaseClient,
	overrides?: Parameters<typeof seedWorkspace>[1],
) => {
	const workspaceId = await seedWorkspace(tx, overrides);
	const ownerId = await seedUser(tx);
	await addMember(tx, { userId: ownerId, workspaceId, role: "owner" });
	return workspaceId;
};

const buildHandler = (
	tx: DatabaseClient,
	query: { token: string; userId: string },
) =>
	getWorkspaceInvitationHandler({
		query,
		invitationRepository: workspaceInvitationDrizzleRepository(tx),
		userRepository: userDrizzleRepository(tx),
		workspaceRepository: workspaceDrizzleRepository(tx),
		publicAssetStorage,
	});

describe("Get-Workspace-Invitation Integration Tests", () => {
	test("Should return the invitation details for a valid pending invitation", async () => {
		await runTestInTransaction(async (tx) => {
			const email = inviteEmail("invitado");
			const userId = await seedUser(tx, { email });
			const workspaceId = await seedWorkspaceWithOwner(tx, {
				name: "Taller Central",
				companyLogoKey: "logos/taller.png",
			});
			const { token } = await seedWorkspaceInvitation(tx, {
				workspaceId,
				email,
				role: "technician",
			});

			const result = await buildHandler(tx, { token, userId });

			expect(result.isSuccess).toBe(true);
			if (result.isFailure) return;

			expect(result.value).toMatchObject({
				workspaceId,
				workspaceName: "Taller Central",
				workspaceLogoUrl: "https://cdn.test/logos/taller.png",
				role: "technician",
				status: "pending",
			});
			expect(new Date(result.value.expiresAt).toISOString()).toBe(
				result.value.expiresAt,
			);
		});
	});

	test("Should return a null logo url when the workspace has no logo", async () => {
		await runTestInTransaction(async (tx) => {
			const email = inviteEmail("invitado");
			const userId = await seedUser(tx, { email });
			const workspaceId = await seedWorkspaceWithOwner(tx);
			const { token } = await seedWorkspaceInvitation(tx, {
				workspaceId,
				email,
			});

			const result = await buildHandler(tx, { token, userId });

			expect(result.isSuccess).toBe(true);
			if (result.isFailure) return;
			expect(result.value.workspaceLogoUrl).toBeNull();
		});
	});

	test("Should derive expired status when a pending invitation is past its expiration", async () => {
		await runTestInTransaction(async (tx) => {
			const email = inviteEmail("invitado");
			const userId = await seedUser(tx, { email });
			const workspaceId = await seedWorkspaceWithOwner(tx);
			const { token } = await seedExpiredWorkspaceInvitation(tx, {
				workspaceId,
				email,
			});

			const result = await buildHandler(tx, { token, userId });

			expect(result.isSuccess).toBe(true);
			if (result.isFailure) return;
			expect(result.value.status).toBe("expired");
		});
	});

	test("Should return the persisted status for accepted, rejected and cancelled invitations", async () => {
		await runTestInTransaction(async (tx) => {
			const workspaceId = await seedWorkspaceWithOwner(tx);
			const repository = workspaceInvitationDrizzleRepository(tx);

			for (const status of ["accepted", "rejected", "cancelled"] as const) {
				const email = inviteEmail(status);
				const userId = await seedUser(tx, { email });
				const { invitation, token } = await seedWorkspaceInvitation(tx, {
					workspaceId,
					email,
				});

				if (status === "accepted") invitation.accept();
				if (status === "rejected") invitation.reject();
				if (status === "cancelled") invitation.cancel();
				await repository.update(invitation);

				const result = await buildHandler(tx, { token, userId });

				expect(result.isSuccess).toBe(true);
				if (result.isFailure) return;
				expect(result.value.status).toBe(status);
			}
		});
	});

	test("Should return INVITATION_NOT_FOUND when the token does not exist", async () => {
		await runTestInTransaction(async (tx) => {
			const userId = await seedUser(tx, { email: inviteEmail("usuario") });

			const result = await buildHandler(tx, {
				token: "nonexistent-token",
				userId,
			});

			expect(result.isFailure).toBe(true);
			if (result.isSuccess) return;
			expect(result.error.code).toBe(workspaceInvitationErrors.NOT_FOUND.code);
		});
	});

	test("Should return INVITATION_EMAIL_MISMATCH when the account email differs", async () => {
		await runTestInTransaction(async (tx) => {
			const userId = await seedUser(tx, { email: inviteEmail("usuario") });
			const workspaceId = await seedWorkspaceWithOwner(tx);
			const { token } = await seedWorkspaceInvitation(tx, {
				workspaceId,
				email: inviteEmail("destinatario"),
			});

			const result = await buildHandler(tx, { token, userId });

			expect(result.isFailure).toBe(true);
			if (result.isSuccess) return;
			expect(result.error.code).toBe(
				workspaceInvitationErrors.EMAIL_MISMATCH.code,
			);
		});
	});

	test("Should return USER_NOT_FOUND when the user does not exist", async () => {
		await runTestInTransaction(async (tx) => {
			const workspaceId = await seedWorkspaceWithOwner(tx);
			const { token } = await seedWorkspaceInvitation(tx, {
				workspaceId,
				email: inviteEmail("destinatario"),
			});

			const result = await buildHandler(tx, { token, userId: ulid() });

			expect(result.isFailure).toBe(true);
			if (result.isSuccess) return;
			expect(result.error.code).toBe(USER_ERROR_CODES.NOT_FOUND);
		});
	});
});
