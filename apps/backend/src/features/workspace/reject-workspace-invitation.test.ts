import { describe, expect, test } from "bun:test";
import type { DatabaseClient } from "@serviceflow/backend/shared/database";
import { workspaceInvitations } from "@serviceflow/backend/shared/database";
import { seedUser } from "@serviceflow/backend/shared/database/seeds/user.seeds";
import {
	seedExpiredWorkspaceInvitation,
	seedWorkspace,
	seedWorkspaceInvitation,
} from "@serviceflow/backend/shared/database/seeds/workspace.seeds";
import { runTestInTransaction } from "@serviceflow/backend/shared/tests";
import { USER_ERROR_CODES } from "@serviceflow/error-codes";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid/non-secure";
import { ulid } from "ulidx";
import { userDrizzleRepository } from "../user/common/user-drizzle-repository";
import { workspaceInvitationErrors } from "./common/workspace-invitation.errors";
import { workspaceInvitationDrizzleRepository } from "./common/workspace-invitation-drizzle-repository";
import { hashWorkspaceInvitationToken } from "./common/workspace-invitation-token";
import { rejectWorkspaceInvitationHandler } from "./reject-workspace-invitation";

const inviteEmail = (prefix: string) => `${prefix}-${ulid()}@example.com`;

const buildHandler = (
	tx: DatabaseClient,
	command: { token: string; userId: string },
) =>
	rejectWorkspaceInvitationHandler({
		command,
		invitationRepository: workspaceInvitationDrizzleRepository(tx),
		userRepository: userDrizzleRepository(tx),
	});

const countInvitations = async (tx: DatabaseClient, token: string) => {
	const rows = await tx
		.select()
		.from(workspaceInvitations)
		.where(
			eq(workspaceInvitations.tokenHash, hashWorkspaceInvitationToken(token)),
		);
	return rows;
};

describe("Reject-Workspace-Invitation Integration Tests", () => {
	test("Should reject a valid invitation marking it as rejected", async () => {
		await runTestInTransaction(async (tx) => {
			const email = inviteEmail("invitado");
			const userId = await seedUser(tx, { email });
			const workspaceId = await seedWorkspace(tx);
			const { token } = await seedWorkspaceInvitation(tx, {
				workspaceId,
				email,
			});

			const result = await buildHandler(tx, {
				token: token,
				userId,
			});

			expect(result.isSuccess).toBe(true);

			const remaining = await countInvitations(tx, token);
			expect(remaining.length).toBe(1);
			expect(remaining[0]?.status).toBe("rejected");
			expect(remaining[0]?.rejectedAt).toBeDefined();
		});
	});

	test("Should return USER_NOT_FOUND when the user does not exist", async () => {
		await runTestInTransaction(async (tx) => {
			const workspaceId = await seedWorkspace(tx);
			const { token } = await seedWorkspaceInvitation(tx, {
				workspaceId,
				email: inviteEmail("invitado"),
			});

			const result = await buildHandler(tx, {
				token: token,
				userId: ulid(),
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(USER_ERROR_CODES.NOT_FOUND);

			const stillThere = await countInvitations(tx, token);
			expect(stillThere.length).toBe(1);
		});
	});

	test("Should return INVITATION_NOT_FOUND when the token does not exist", async () => {
		await runTestInTransaction(async (tx) => {
			const email = inviteEmail("invitado");
			const userId = await seedUser(tx, { email });
			const _workspaceId = await seedWorkspace(tx);

			const result = await buildHandler(tx, {
				token: nanoid(21),
				userId,
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(workspaceInvitationErrors.NOT_FOUND.code);
		});
	});

	test("Should return INVITATION_EXPIRED when the invitation has expired", async () => {
		await runTestInTransaction(async (tx) => {
			const email = inviteEmail("invitado");
			const userId = await seedUser(tx, { email });
			const workspaceId = await seedWorkspace(tx);
			const { token } = await seedExpiredWorkspaceInvitation(tx, {
				workspaceId,
				email,
			});

			const result = await buildHandler(tx, {
				token: token,
				userId,
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(workspaceInvitationErrors.EXPIRED.code);

			const stillThere = await countInvitations(tx, token);
			expect(stillThere.length).toBe(1);
		});
	});

	test("Should return INVITATION_EMAIL_MISMATCH when the user email differs from the invitation", async () => {
		await runTestInTransaction(async (tx) => {
			const userId = await seedUser(tx, { email: inviteEmail("usuario") });
			const workspaceId = await seedWorkspace(tx);
			const { token } = await seedWorkspaceInvitation(tx, {
				workspaceId,
				email: inviteEmail("destinatario"),
			});

			const result = await buildHandler(tx, {
				token: token,
				userId,
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(
				workspaceInvitationErrors.EMAIL_MISMATCH.code,
			);

			const still = await countInvitations(tx, token);
			expect(still.length).toBe(1);
		});
	});

	test("Should return INVITATION_ALREADY_REJECTED when the token is reused after rejection", async () => {
		await runTestInTransaction(async (tx) => {
			const email = inviteEmail("invitado");
			const userId = await seedUser(tx, { email });
			const workspaceId = await seedWorkspace(tx);
			const { token } = await seedWorkspaceInvitation(tx, {
				workspaceId,
				email,
			});

			const first = await buildHandler(tx, {
				token: token,
				userId,
			});
			expect(first.isSuccess).toBe(true);

			const second = await buildHandler(tx, {
				token: token,
				userId,
			});
			expect(second.isFailure).toBe(true);
			expect(second.error.code).toBe(
				workspaceInvitationErrors.ALREADY_REJECTED.code,
			);
		});
	});

	test("Should return INVITATION_ALREADY_ACCEPTED when the invitation was already accepted", async () => {
		await runTestInTransaction(async (tx) => {
			const email = inviteEmail("invitado");
			const userId = await seedUser(tx, { email });
			const workspaceId = await seedWorkspace(tx);
			const { invitation, token } = await seedWorkspaceInvitation(tx, {
				workspaceId,
				email,
			});

			const acceptResult = invitation.accept();
			expect(acceptResult.isSuccess).toBe(true);
			await workspaceInvitationDrizzleRepository(tx).update(invitation);

			const result = await buildHandler(tx, { token, userId });

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(
				workspaceInvitationErrors.ALREADY_ACCEPTED.code,
			);

			const remaining = await countInvitations(tx, token);
			expect(remaining[0]?.status).toBe("accepted");
		});
	});

	test("Should allow only one rejection when the same invitation is rejected concurrently", async () => {
		await runTestInTransaction(async (tx) => {
			const email = inviteEmail("invitado");
			const userId = await seedUser(tx, { email });
			const workspaceId = await seedWorkspace(tx);
			const { token } = await seedWorkspaceInvitation(tx, {
				workspaceId,
				email,
			});

			const results = await Promise.all([
				buildHandler(tx, { token, userId }),
				buildHandler(tx, { token, userId }),
			]);

			const successes = results.filter((result) => result.isSuccess);
			const failures = results.filter((result) => result.isFailure);

			expect(successes.length).toBe(1);
			expect(failures.length).toBe(1);
			expect([
				workspaceInvitationErrors.STATE_CHANGED.code,
				workspaceInvitationErrors.ALREADY_REJECTED.code,
			]).toContain(failures[0]?.error.code ?? "");

			const remaining = await countInvitations(tx, token);
			expect(remaining[0]?.status).toBe("rejected");
		});
	});
});
