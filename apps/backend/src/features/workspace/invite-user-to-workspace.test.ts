import { describe, expect, mock, test } from "bun:test";
import type { DatabaseClient } from "@serviceflow/backend/shared/database";
import { workspaceInvitations } from "@serviceflow/backend/shared/database";
import { seedUser } from "@serviceflow/backend/shared/database/seeds/user.seeds";
import {
	addMember,
	seedExpiredWorkspaceInvitation,
	seedWorkspace,
} from "@serviceflow/backend/shared/database/seeds/workspace.seeds";
import { runTestInTransaction } from "@serviceflow/backend/shared/tests";
import {
	USER_ERROR_CODES,
	WORKSPACE_ERROR_CODES,
} from "@serviceflow/error-codes";
import { and, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { ulid } from "ulidx";
import { userDrizzleRepository } from "../user/common/user-drizzle-repository";
import { acceptWorkspaceInvitationHandler } from "./accept-workspace-invitation";
import { cancelWorkspaceInvitationHandler } from "./cancel-workspace-invitation";
import type {
	MailService,
	SendWorkspaceInvitationParams,
} from "./common/mail-service";
import { workspaceMemberDrizzleRepository } from "./common/workspace-drizzle-member-repository";
import { workspaceDrizzleRepository } from "./common/workspace-drizzle-repository";
import {
	type InvitationRole,
	WorkspaceInvitation,
} from "./common/workspace-invitation.model";
import { workspaceInvitationDrizzleRepository } from "./common/workspace-invitation-drizzle-repository";
import {
	generateWorkspaceInvitationToken,
	hashWorkspaceInvitationToken,
} from "./common/workspace-invitation-token";
import type {
	WorkspacesRepositories,
	WorkspacesUnitOfWork,
} from "./common/workspaces.unit-of-work";
import { inviteUserToWorkspaceHandler } from "./invite-user-to-workspace";
import { removeWorkspaceMemberHandler } from "./remove-workspace-member";

const APP_URL = "http://localhost:5173";
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const tokenFromAcceptUrl = (acceptUrl: string | undefined): string =>
	decodeURIComponent(acceptUrl?.split("/").at(-1) ?? "");

const validCommand = (
	inviterId: string,
	workspaceId: string,
	email: string,
	overrides: { role?: InvitationRole } = {},
) => ({
	inviterId,
	workspaceId,
	email,
	role: "viewer" as InvitationRole,
	...overrides,
});

const buildMailService = (sent: SendWorkspaceInvitationParams[]) =>
	({
		sendWorkspaceInvitation: mock(
			async (params: SendWorkspaceInvitationParams) => {
				sent.push(params);
				return { emailId: `email-${nanoid(21)}` };
			},
		),
		cancelInvitationEmail: mock(async () => {}),
	}) as MailService;

const buildHandler = (
	tx: DatabaseClient,
	command: ReturnType<typeof validCommand>,
	mailService: MailService,
) =>
	inviteUserToWorkspaceHandler({
		command,
		invitationRepository: workspaceInvitationDrizzleRepository(tx),
		memberRepository: workspaceMemberDrizzleRepository(tx),
		workspaceRepository: workspaceDrizzleRepository(tx),
		userRepository: userDrizzleRepository(tx),
		mailService,
		appUrl: APP_URL,
	});

const buildUnitOfWork = (tx: DatabaseClient): WorkspacesUnitOfWork => ({
	transaction: async <R>(
		fn: (txRepos: WorkspacesRepositories) => Promise<R>,
	): Promise<R> =>
		fn({
			invitations: workspaceInvitationDrizzleRepository(tx),
			members: workspaceMemberDrizzleRepository(tx),
		}),
});

const acceptInvitation = (tx: DatabaseClient, token: string, userId: string) =>
	acceptWorkspaceInvitationHandler({
		command: { token, userId },
		invitationRepository: workspaceInvitationDrizzleRepository(tx),
		memberRepository: workspaceMemberDrizzleRepository(tx),
		userRepository: userDrizzleRepository(tx),
		unitOfWork: buildUnitOfWork(tx),
	});

describe("Invite-User-To-Workspace Integration Tests", () => {
	test("Should invite a new user, persist the invitation and send the email", async () => {
		await runTestInTransaction(async (tx) => {
			const inviterId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx, { name: "Taller Central" });
			await addMember(tx, { userId: inviterId, workspaceId });
			const command = validCommand(
				inviterId,
				workspaceId,
				`invitado-${ulid()}@example.com`,
				{ role: "technician" },
			);
			const sent: SendWorkspaceInvitationParams[] = [];
			const mailService = buildMailService(sent);

			const result = await buildHandler(tx, command, mailService);

			expect(result.isSuccess).toBe(true);

			const [invitation] = await tx
				.select()
				.from(workspaceInvitations)
				.where(eq(workspaceInvitations.workspaceId, workspaceId));

			expect(invitation).toBeDefined();
			expect(invitation?.email).toBe(command.email.toLowerCase());
			expect(invitation?.workspaceId).toBe(workspaceId);
			expect(invitation?.role).toBe("technician");
			expect(invitation?.tokenHash).toHaveLength(64);
			expect(invitation?.emailId).toBeDefined();

			const now = Date.now();
			expect(invitation?.expiresAt.getTime()).toBeGreaterThan(
				now + SEVEN_DAYS_MS - 1000,
			);
			expect(invitation?.expiresAt.getTime()).toBeLessThan(
				now + SEVEN_DAYS_MS + 1000,
			);

			expect(sent.length).toBe(1);
			expect(sent[0]?.to).toBe(command.email.toLowerCase());
			expect(sent[0]?.workspaceName).toBe("Taller Central");
			expect(sent[0]?.role).toBe("technician");
			const sentToken = tokenFromAcceptUrl(sent[0]?.acceptUrl);
			expect(sent[0]?.acceptUrl).toBe(`${APP_URL}/invitacion/${sentToken}`);
			expect(sentToken).toHaveLength(21);
			expect(invitation?.tokenHash).toBe(
				hashWorkspaceInvitationToken(sentToken),
			);
			expect(invitation?.tokenHash).not.toBe(sentToken);
		});
	});

	test("Should renew an existing invitation rotating the token and keeping a single row", async () => {
		await runTestInTransaction(async (tx) => {
			const inviterId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);
			await addMember(tx, { userId: inviterId, workspaceId });

			const email = `invitee-${ulid()}@example.com`;

			const sent: SendWorkspaceInvitationParams[] = [];
			const firstMail = buildMailService(sent);
			const first = await buildHandler(
				tx,
				validCommand(inviterId, workspaceId, email),
				firstMail,
			);
			expect(first.isSuccess).toBe(true);
			const firstToken = tokenFromAcceptUrl(sent[0]?.acceptUrl);

			sent.length = 0;
			const second = await buildHandler(
				tx,
				validCommand(inviterId, workspaceId, email),
				buildMailService(sent),
			);
			expect(second.isSuccess).toBe(true);

			const rows = await tx
				.select()
				.from(workspaceInvitations)
				.where(
					and(
						eq(workspaceInvitations.workspaceId, workspaceId),
						eq(workspaceInvitations.email, email.toLowerCase()),
					),
				);

			expect(rows.length).toBe(1);
			const secondToken = tokenFromAcceptUrl(sent[0]?.acceptUrl);
			expect(secondToken).toHaveLength(21);
			expect(secondToken).not.toBe(firstToken);
			expect(rows[0]?.tokenHash).toBe(
				hashWorkspaceInvitationToken(secondToken),
			);
			expect(rows[0]?.tokenHash).not.toBe(
				hashWorkspaceInvitationToken(firstToken),
			);
			expect(sent.length).toBe(1);
		});
	});

	test("Should return USER_ALREADY_MEMBER when the email already belongs to a member", async () => {
		await runTestInTransaction(async (tx) => {
			const inviterId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);
			await addMember(tx, { userId: inviterId, workspaceId });

			const memberEmail = `member-${ulid()}@example.com`;
			const memberId = await seedUser(tx, { email: memberEmail });
			await addMember(tx, { userId: memberId, workspaceId });

			const sent: SendWorkspaceInvitationParams[] = [];
			const result = await buildHandler(
				tx,
				validCommand(inviterId, workspaceId, memberEmail),
				buildMailService(sent),
			);

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(WORKSPACE_ERROR_CODES.USER_ALREADY_MEMBER);

			const rows = await tx
				.select()
				.from(workspaceInvitations)
				.where(eq(workspaceInvitations.workspaceId, workspaceId));
			expect(rows.length).toBe(0);
			expect(sent.length).toBe(0);
		});
	});

	test("Should return WORKSPACE_NOT_FOUND when the workspace has no members", async () => {
		await runTestInTransaction(async (tx) => {
			const inviterId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);

			const sent: SendWorkspaceInvitationParams[] = [];
			const result = await buildHandler(
				tx,
				validCommand(inviterId, workspaceId, `invitee-${ulid()}@example.com`),
				buildMailService(sent),
			);

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(WORKSPACE_ERROR_CODES.NOT_FOUND);

			const rows = await tx
				.select()
				.from(workspaceInvitations)
				.where(eq(workspaceInvitations.workspaceId, workspaceId));
			expect(rows.length).toBe(0);
			expect(sent.length).toBe(0);
		});
	});

	test("Should return USER_NOT_FOUND when the inviter does not exist", async () => {
		await runTestInTransaction(async (tx) => {
			const inviterId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);
			await addMember(tx, { userId: inviterId, workspaceId });

			const sent: SendWorkspaceInvitationParams[] = [];
			const result = await buildHandler(
				tx,
				validCommand(ulid(), workspaceId, `invitee-${ulid()}@example.com`),
				buildMailService(sent),
			);

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(USER_ERROR_CODES.NOT_FOUND);

			const rows = await tx
				.select()
				.from(workspaceInvitations)
				.where(eq(workspaceInvitations.workspaceId, workspaceId));
			expect(rows.length).toBe(0);
			expect(sent.length).toBe(0);
		});
	});

	test("Should return INVITATION_INVALID_ROLE when inviting with the owner role", async () => {
		await runTestInTransaction(async (tx) => {
			const inviterId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);
			await addMember(tx, { userId: inviterId, workspaceId });

			const sent: SendWorkspaceInvitationParams[] = [];
			const result = await buildHandler(
				tx,
				{
					inviterId,
					workspaceId,
					email: `invitee-${ulid()}@example.com`,
					role: "owner" as InvitationRole,
				},
				buildMailService(sent),
			);

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(
				WORKSPACE_ERROR_CODES.INVITATION_INVALID_ROLE,
			);

			const rows = await tx
				.select()
				.from(workspaceInvitations)
				.where(eq(workspaceInvitations.workspaceId, workspaceId));
			expect(rows.length).toBe(0);
			expect(sent.length).toBe(0);
		});
	});

	test("Should return INVITATION_INVALID_EMAIL when the email format is invalid", async () => {
		await runTestInTransaction(async (tx) => {
			const inviterId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);
			await addMember(tx, { userId: inviterId, workspaceId });

			const sent: SendWorkspaceInvitationParams[] = [];
			const result = await buildHandler(
				tx,
				validCommand(inviterId, workspaceId, "not-an-email"),
				buildMailService(sent),
			);

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(
				WORKSPACE_ERROR_CODES.INVITATION_INVALID_EMAIL,
			);
			expect(sent.length).toBe(0);
		});
	});

	test("Should return WORKSPACE_NOT_FOUND when the workspace id is empty or whitespace", async () => {
		await runTestInTransaction(async (tx) => {
			const inviterId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);
			await addMember(tx, { userId: inviterId, workspaceId });

			const sent: SendWorkspaceInvitationParams[] = [];
			const result = await buildHandler(
				tx,
				validCommand(inviterId, "   ", `invitee-${ulid()}@example.com`),
				buildMailService(sent),
			);

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(WORKSPACE_ERROR_CODES.NOT_FOUND);

			const rows = await tx
				.select()
				.from(workspaceInvitations)
				.where(eq(workspaceInvitations.workspaceId, workspaceId));
			expect(rows.length).toBe(0);
			expect(sent.length).toBe(0);
		});
	});

	for (const role of ["admin", "technician", "viewer"] as const) {
		test(`Should invite a user with the ${role} role`, async () => {
			await runTestInTransaction(async (tx) => {
				const inviterId = await seedUser(tx);
				const workspaceId = await seedWorkspace(tx);
				await addMember(tx, { userId: inviterId, workspaceId });

				const sent: SendWorkspaceInvitationParams[] = [];
				const result = await buildHandler(
					tx,
					validCommand(
						inviterId,
						workspaceId,
						`invitee-${ulid()}@example.com`,
						{ role },
					),
					buildMailService(sent),
				);

				expect(result.isSuccess).toBe(true);
				expect(sent[0]?.role).toBe(role);

				const [invitation] = await tx
					.select()
					.from(workspaceInvitations)
					.where(
						and(
							eq(workspaceInvitations.workspaceId, workspaceId),
							eq(workspaceInvitations.email, sent[0]?.to as string),
						),
					);
				expect(invitation?.role).toBe(role);
			});
		});
	}

	test("Should renew an existing invitation when re-inviting with a different email case", async () => {
		await runTestInTransaction(async (tx) => {
			const inviterId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);
			await addMember(tx, { userId: inviterId, workspaceId });

			const email = `invitee-${ulid()}@example.com`;
			const first = await buildHandler(
				tx,
				validCommand(inviterId, workspaceId, email),
				buildMailService([]),
			);
			expect(first.isSuccess).toBe(true);

			const sent: SendWorkspaceInvitationParams[] = [];
			const second = await buildHandler(
				tx,
				validCommand(inviterId, workspaceId, email.toUpperCase()),
				buildMailService(sent),
			);
			expect(second.isSuccess).toBe(true);

			const rows = await tx
				.select()
				.from(workspaceInvitations)
				.where(
					and(
						eq(workspaceInvitations.workspaceId, workspaceId),
						eq(workspaceInvitations.email, email.toLowerCase()),
					),
				);

			expect(rows.length).toBe(1);
			expect(sent[0]?.to).toBe(email.toLowerCase());
			expect(rows[0]?.tokenHash).toBe(
				hashWorkspaceInvitationToken(tokenFromAcceptUrl(sent[0]?.acceptUrl)),
			);
		});
	});

	test("Should not persist the invitation when the mail service fails", async () => {
		await runTestInTransaction(async (tx) => {
			const inviterId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);
			await addMember(tx, { userId: inviterId, workspaceId });

			const failingMailService = {
				sendWorkspaceInvitation: mock(async () => {
					throw new Error("Resend service unavailable");
				}),
				cancelInvitationEmail: mock(async () => {}),
			} as MailService;

			const exec = () =>
				buildHandler(
					tx,
					validCommand(inviterId, workspaceId, `invitee-${ulid()}@example.com`),
					failingMailService,
				);

			expect(exec()).rejects.toThrow("Resend service unavailable");

			const rows = await tx
				.select()
				.from(workspaceInvitations)
				.where(eq(workspaceInvitations.workspaceId, workspaceId));
			expect(rows.length).toBe(0);
		});
	});

	test("Should renew an existing invitation preserving the custom expiration days", async () => {
		await runTestInTransaction(async (tx) => {
			const inviterId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);
			await addMember(tx, { userId: inviterId, workspaceId });

			const email = `invitee-${ulid()}@example.com`;
			const created = WorkspaceInvitation.create({
				tokenHash: hashWorkspaceInvitationToken(
					generateWorkspaceInvitationToken(),
				),
				workspaceId,
				role: "viewer",
				email,
				expirationDays: 2,
			});
			expect(created.isSuccess).toBe(true);
			await workspaceInvitationDrizzleRepository(tx).save(created.value);

			const sent: SendWorkspaceInvitationParams[] = [];
			const result = await buildHandler(
				tx,
				validCommand(inviterId, workspaceId, email),
				buildMailService(sent),
			);
			expect(result.isSuccess).toBe(true);

			const [invitation] = await tx
				.select()
				.from(workspaceInvitations)
				.where(
					and(
						eq(workspaceInvitations.workspaceId, workspaceId),
						eq(workspaceInvitations.email, email.toLowerCase()),
					),
				);

			expect(invitation?.expirationDays).toBe(2);
			expect(invitation?.expiresAt.getTime()).toBeLessThan(
				Date.now() + 3 * 24 * 60 * 60 * 1000,
			);
			expect(invitation?.tokenHash).toBe(
				hashWorkspaceInvitationToken(tokenFromAcceptUrl(sent[0]?.acceptUrl)),
			);
		});
	});

	test("Should reissue a rejected invitation with a new token and pending status", async () => {
		await runTestInTransaction(async (tx) => {
			const inviterId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);
			await addMember(tx, { userId: inviterId, workspaceId });

			const email = `invitee-${ulid()}@example.com`;
			const sent: SendWorkspaceInvitationParams[] = [];
			const first = await buildHandler(
				tx,
				validCommand(inviterId, workspaceId, email),
				buildMailService(sent),
			);
			expect(first.isSuccess).toBe(true);
			const firstHash = hashWorkspaceInvitationToken(
				tokenFromAcceptUrl(sent[0]?.acceptUrl),
			);

			const [existing] = await tx
				.select()
				.from(workspaceInvitations)
				.where(
					and(
						eq(workspaceInvitations.workspaceId, workspaceId),
						eq(workspaceInvitations.email, email.toLowerCase()),
					),
				);
			await tx
				.update(workspaceInvitations)
				.set({ status: "rejected", rejectedAt: new Date() })
				.where(
					eq(workspaceInvitations.tokenHash, existing?.tokenHash as string),
				);

			sent.length = 0;
			const second = await buildHandler(
				tx,
				validCommand(inviterId, workspaceId, email),
				buildMailService(sent),
			);
			expect(second.isSuccess).toBe(true);
			expect(sent.length).toBe(1);

			const [reissued] = await tx
				.select()
				.from(workspaceInvitations)
				.where(
					and(
						eq(workspaceInvitations.workspaceId, workspaceId),
						eq(workspaceInvitations.email, email.toLowerCase()),
					),
				);

			expect(reissued?.status).toBe("pending");
			expect(reissued?.rejectedAt).toBeNull();
			expect(reissued?.tokenHash).toBe(
				hashWorkspaceInvitationToken(tokenFromAcceptUrl(sent[0]?.acceptUrl)),
			);
			expect(reissued?.tokenHash).not.toBe(firstHash);
		});
	});

	test("Should create a new pending invitation when re-inviting an accepted invitation for a user who is no longer a member", async () => {
		await runTestInTransaction(async (tx) => {
			const inviterId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);
			await addMember(tx, { userId: inviterId, workspaceId });

			const email = `invitee-${ulid()}@example.com`;
			const inviteeId = await seedUser(tx, { email });

			const firstSent: SendWorkspaceInvitationParams[] = [];
			const first = await buildHandler(
				tx,
				validCommand(inviterId, workspaceId, email, { role: "viewer" }),
				buildMailService(firstSent),
			);
			expect(first.isSuccess).toBe(true);
			const firstToken = tokenFromAcceptUrl(firstSent[0]?.acceptUrl);
			const firstHash = hashWorkspaceInvitationToken(firstToken);

			const acceptedResult = await acceptInvitation(tx, firstToken, inviteeId);
			expect(acceptedResult.isSuccess).toBe(true);

			const [acceptedBefore] = await tx
				.select()
				.from(workspaceInvitations)
				.where(eq(workspaceInvitations.tokenHash, firstHash));
			expect(acceptedBefore?.status).toBe("accepted");

			const removeResult = await removeWorkspaceMemberHandler({
				command: {
					workspaceId,
					requesterUserId: inviterId,
					targetUserId: inviteeId,
				},
				workspaceMemberRepository: workspaceMemberDrizzleRepository(tx),
			});
			expect(removeResult.isSuccess).toBe(true);

			const sent: SendWorkspaceInvitationParams[] = [];
			const second = await buildHandler(
				tx,
				validCommand(inviterId, workspaceId, email, { role: "admin" }),
				buildMailService(sent),
			);
			expect(second.isSuccess).toBe(true);
			expect(sent.length).toBe(1);
			expect(sent[0]?.role).toBe("admin");

			const rows = await tx
				.select()
				.from(workspaceInvitations)
				.where(
					and(
						eq(workspaceInvitations.workspaceId, workspaceId),
						eq(workspaceInvitations.email, email.toLowerCase()),
					),
				);
			expect(rows.length).toBe(2);

			const accepted = rows.find((row) => row.id === acceptedBefore?.id);
			expect(accepted).toBeDefined();
			expect(accepted?.id).toBe(acceptedBefore?.id);
			expect(accepted?.tokenHash).toBe(firstHash);
			expect(accepted?.status).toBe("accepted");
			expect(accepted?.role).toBe("viewer");
			expect(accepted?.acceptedAt).toEqual(acceptedBefore?.acceptedAt);
			expect(accepted?.expiresAt).toEqual(acceptedBefore?.expiresAt);

			const pending = rows.find((row) => row.status === "pending");
			expect(pending).toBeDefined();
			expect(pending?.id).not.toBe(accepted?.id);
			expect(pending?.tokenHash).toBe(
				hashWorkspaceInvitationToken(tokenFromAcceptUrl(sent[0]?.acceptUrl)),
			);
			expect(pending?.tokenHash).not.toBe(firstHash);
			expect(pending?.role).toBe("admin");
			expect(pending?.acceptedAt).toBeNull();
			expect(pending?.expiresAt.getTime()).toBeGreaterThan(Date.now());

			const cancelResult = await cancelWorkspaceInvitationHandler({
				command: {
					workspaceId,
					invitationTokenHash: pending?.tokenHash as string,
				},
				workspaceInvitationRepository: workspaceInvitationDrizzleRepository(tx),
				mailService: {
					sendWorkspaceInvitation: mock(async () => ({ emailId: "" })),
					cancelInvitationEmail: mock(async () => {}),
				} as MailService,
			});
			expect(cancelResult.isSuccess).toBe(true);

			const rowsAfterCancel = await tx
				.select()
				.from(workspaceInvitations)
				.where(
					and(
						eq(workspaceInvitations.workspaceId, workspaceId),
						eq(workspaceInvitations.email, email.toLowerCase()),
					),
				);
			const acceptedAfterCancel = rowsAfterCancel.find(
				(row) => row.id === acceptedBefore?.id,
			);
			expect(acceptedAfterCancel?.status).toBe("accepted");
			expect(acceptedAfterCancel?.tokenHash).toBe(firstHash);
			expect(acceptedAfterCancel?.role).toBe("viewer");

			const cancelled = rowsAfterCancel.find((row) => row.id === pending?.id);
			expect(cancelled?.status).toBe("cancelled");
		});
	});

	test("Should reject re-inviting an accepted invitation while the user is still a member", async () => {
		await runTestInTransaction(async (tx) => {
			const inviterId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);
			await addMember(tx, { userId: inviterId, workspaceId });

			const email = `invitee-${ulid()}@example.com`;
			const inviteeId = await seedUser(tx, { email });

			const firstSent: SendWorkspaceInvitationParams[] = [];
			const first = await buildHandler(
				tx,
				validCommand(inviterId, workspaceId, email, { role: "viewer" }),
				buildMailService(firstSent),
			);
			expect(first.isSuccess).toBe(true);
			const firstToken = tokenFromAcceptUrl(firstSent[0]?.acceptUrl);
			const firstHash = hashWorkspaceInvitationToken(firstToken);

			const acceptedResult = await acceptInvitation(tx, firstToken, inviteeId);
			expect(acceptedResult.isSuccess).toBe(true);

			const [acceptedBefore] = await tx
				.select()
				.from(workspaceInvitations)
				.where(eq(workspaceInvitations.tokenHash, firstHash));

			const sent: SendWorkspaceInvitationParams[] = [];
			const second = await buildHandler(
				tx,
				validCommand(inviterId, workspaceId, email, { role: "admin" }),
				buildMailService(sent),
			);

			expect(second.isFailure).toBe(true);
			expect(second.error.code).toBe(WORKSPACE_ERROR_CODES.USER_ALREADY_MEMBER);
			expect(sent.length).toBe(0);

			const rows = await tx
				.select()
				.from(workspaceInvitations)
				.where(
					and(
						eq(workspaceInvitations.workspaceId, workspaceId),
						eq(workspaceInvitations.email, email.toLowerCase()),
					),
				);
			expect(rows.length).toBe(1);
			expect(rows[0]?.id).toBe(acceptedBefore?.id);
			expect(rows[0]?.status).toBe("accepted");
			expect(rows[0]?.role).toBe("viewer");
			expect(rows[0]?.acceptedAt).toEqual(acceptedBefore?.acceptedAt);
		});
	});

	test("Should reject re-inviting a user with an active pending invitation when the role is different", async () => {
		await runTestInTransaction(async (tx) => {
			const inviterId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);
			await addMember(tx, { userId: inviterId, workspaceId });

			const email = `invitee-${ulid()}@example.com`;
			const firstSent: SendWorkspaceInvitationParams[] = [];
			const firstMail = buildMailService(firstSent);
			const first = await buildHandler(
				tx,
				validCommand(inviterId, workspaceId, email, { role: "admin" }),
				firstMail,
			);
			expect(first.isSuccess).toBe(true);
			const firstHash = hashWorkspaceInvitationToken(
				tokenFromAcceptUrl(firstSent[0]?.acceptUrl),
			);

			const secondSent: SendWorkspaceInvitationParams[] = [];
			const secondMail = buildMailService(secondSent);
			const second = await buildHandler(
				tx,
				validCommand(inviterId, workspaceId, email, { role: "viewer" }),
				secondMail,
			);

			expect(second.isFailure).toBe(true);
			expect(second.error.code).toBe(
				WORKSPACE_ERROR_CODES.INVITATION_CANNOT_CHANGE_ROLE,
			);
			expect(secondSent.length).toBe(0);
			expect(secondMail.cancelInvitationEmail).not.toHaveBeenCalled();

			const [persisted] = await tx
				.select()
				.from(workspaceInvitations)
				.where(
					and(
						eq(workspaceInvitations.workspaceId, workspaceId),
						eq(workspaceInvitations.email, email.toLowerCase()),
					),
				);

			expect(persisted?.status).toBe("pending");
			expect(persisted?.role).toBe("admin");
			expect(persisted?.tokenHash).toBe(firstHash);
		});
	});

	test("Should allow renewing an expired pending invitation with the same role", async () => {
		await runTestInTransaction(async (tx) => {
			const inviterId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);
			await addMember(tx, { userId: inviterId, workspaceId });

			const email = `invitee-${ulid()}@example.com`;
			const { invitation: expired } = await seedExpiredWorkspaceInvitation(tx, {
				workspaceId,
				email,
			});

			const sent: SendWorkspaceInvitationParams[] = [];
			const result = await buildHandler(
				tx,
				validCommand(inviterId, workspaceId, email, { role: expired.role }),
				buildMailService(sent),
			);

			expect(result.isSuccess).toBe(true);
			expect(sent.length).toBe(1);
			expect(sent[0]?.role).toBe(expired.role);

			const allRows = await tx
				.select()
				.from(workspaceInvitations)
				.where(eq(workspaceInvitations.workspaceId, workspaceId));
			expect(allRows.length).toBe(1);

			const [renewed] = allRows;

			expect(renewed?.status).toBe("pending");
			expect(renewed?.role).toBe(expired.role);
			expect(renewed?.expiresAt.getTime()).toBeGreaterThan(Date.now());
			expect(renewed?.tokenHash).not.toBe(expired.tokenHash);
		});
	});

	test("Should reject renewing an expired pending invitation when the role is different", async () => {
		await runTestInTransaction(async (tx) => {
			const inviterId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);
			await addMember(tx, { userId: inviterId, workspaceId });

			const email = `invitee-${ulid()}@example.com`;
			const { invitation: expired } = await seedExpiredWorkspaceInvitation(tx, {
				workspaceId,
				email,
			});

			const sent: SendWorkspaceInvitationParams[] = [];
			const result = await buildHandler(
				tx,
				validCommand(inviterId, workspaceId, email, { role: "admin" }),
				buildMailService(sent),
			);

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(
				WORKSPACE_ERROR_CODES.INVITATION_CANNOT_CHANGE_ROLE,
			);
			expect(sent.length).toBe(0);

			const allRows = await tx
				.select()
				.from(workspaceInvitations)
				.where(eq(workspaceInvitations.workspaceId, workspaceId));
			expect(allRows.length).toBe(1);

			const [persisted] = allRows;

			expect(persisted?.status).toBe("pending");
			expect(persisted?.role).toBe(expired.role);
			expect(persisted?.tokenHash).toBe(expired.tokenHash);
		});
	});

	test("Should reissue a cancelled invitation with a different role updating the persisted role and email", async () => {
		await runTestInTransaction(async (tx) => {
			const inviterId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);
			await addMember(tx, { userId: inviterId, workspaceId });

			const email = `invitee-${ulid()}@example.com`;
			const firstSent: SendWorkspaceInvitationParams[] = [];
			const first = await buildHandler(
				tx,
				validCommand(inviterId, workspaceId, email, { role: "viewer" }),
				buildMailService(firstSent),
			);
			expect(first.isSuccess).toBe(true);
			const firstHash = hashWorkspaceInvitationToken(
				tokenFromAcceptUrl(firstSent[0]?.acceptUrl),
			);

			await tx
				.update(workspaceInvitations)
				.set({ status: "cancelled", cancelledAt: new Date() })
				.where(eq(workspaceInvitations.tokenHash, firstHash));

			const secondSent: SendWorkspaceInvitationParams[] = [];
			const second = await buildHandler(
				tx,
				validCommand(inviterId, workspaceId, email, { role: "admin" }),
				buildMailService(secondSent),
			);

			expect(second.isSuccess).toBe(true);
			expect(secondSent.length).toBe(1);
			expect(secondSent[0]?.role).toBe("admin");

			const [reissued] = await tx
				.select()
				.from(workspaceInvitations)
				.where(
					and(
						eq(workspaceInvitations.workspaceId, workspaceId),
						eq(workspaceInvitations.email, email.toLowerCase()),
					),
				);

			expect(reissued?.status).toBe("pending");
			expect(reissued?.cancelledAt).toBeNull();
			expect(reissued?.role).toBe("admin");
			expect(reissued?.tokenHash).toBe(
				hashWorkspaceInvitationToken(
					tokenFromAcceptUrl(secondSent[0]?.acceptUrl),
				),
			);
			expect(reissued?.tokenHash).not.toBe(firstHash);
		});
	});

	test("Should reissue a rejected invitation with a different role updating the persisted role and email", async () => {
		await runTestInTransaction(async (tx) => {
			const inviterId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);
			await addMember(tx, { userId: inviterId, workspaceId });

			const email = `invitee-${ulid()}@example.com`;
			const firstSent: SendWorkspaceInvitationParams[] = [];
			const first = await buildHandler(
				tx,
				validCommand(inviterId, workspaceId, email, { role: "viewer" }),
				buildMailService(firstSent),
			);
			expect(first.isSuccess).toBe(true);
			const firstHash = hashWorkspaceInvitationToken(
				tokenFromAcceptUrl(firstSent[0]?.acceptUrl),
			);

			await tx
				.update(workspaceInvitations)
				.set({ status: "rejected", rejectedAt: new Date() })
				.where(eq(workspaceInvitations.tokenHash, firstHash));

			const secondSent: SendWorkspaceInvitationParams[] = [];
			const second = await buildHandler(
				tx,
				validCommand(inviterId, workspaceId, email, { role: "technician" }),
				buildMailService(secondSent),
			);

			expect(second.isSuccess).toBe(true);
			expect(secondSent.length).toBe(1);
			expect(secondSent[0]?.role).toBe("technician");

			const [reissued] = await tx
				.select()
				.from(workspaceInvitations)
				.where(
					and(
						eq(workspaceInvitations.workspaceId, workspaceId),
						eq(workspaceInvitations.email, email.toLowerCase()),
					),
				);

			expect(reissued?.status).toBe("pending");
			expect(reissued?.rejectedAt).toBeNull();
			expect(reissued?.role).toBe("technician");
			expect(reissued?.tokenHash).toBe(
				hashWorkspaceInvitationToken(
					tokenFromAcceptUrl(secondSent[0]?.acceptUrl),
				),
			);
			expect(reissued?.tokenHash).not.toBe(firstHash);
		});
	});

	test("Should return INVITATION_INVALID_ROLE when renewing an existing invitation with the owner role", async () => {
		await runTestInTransaction(async (tx) => {
			const inviterId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);
			await addMember(tx, { userId: inviterId, workspaceId });

			const email = `invitee-${ulid()}@example.com`;
			const first = await buildHandler(
				tx,
				validCommand(inviterId, workspaceId, email, { role: "viewer" }),
				buildMailService([]),
			);
			expect(first.isSuccess).toBe(true);

			const sent: SendWorkspaceInvitationParams[] = [];
			const second = await buildHandler(
				tx,
				validCommand(inviterId, workspaceId, email, {
					role: "owner" as InvitationRole,
				}),
				buildMailService(sent),
			);

			expect(second.isFailure).toBe(true);
			expect(second.error.code).toBe(
				WORKSPACE_ERROR_CODES.INVITATION_INVALID_ROLE,
			);
			expect(sent.length).toBe(0);
		});
	});
});
