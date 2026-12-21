import { describe, expect, test } from "bun:test";
import { WORKSPACE_ERROR_CODES } from "@serviceflow/error-codes";
import {
	type InvitationRole,
	WorkspaceInvitation,
} from "./workspace-invitation.model";

const buildInvitation = (overrides?: {
	role?: InvitationRole;
	status?: "pending" | "accepted" | "cancelled" | "rejected";
	expiresAt?: Date;
}) =>
	WorkspaceInvitation.reconstitute({
		id: "01H8X5Y9Z0123456789ABCDEF1",
		tokenHash: "a".repeat(64),
		workspaceId: "01H8X5Y9Z0123456789ABCDEF2",
		role: overrides?.role ?? "viewer",
		email: "juan@example.com",
		expiresAt: overrides?.expiresAt ?? new Date(Date.now() + 86_400_000),
		createdAt: new Date(Date.now() - 86_400_000),
		expirationDays: 7,
		emailId: "email-1",
		status: overrides?.status ?? "pending",
		acceptedAt: overrides?.status === "accepted" ? new Date() : null,
		cancelledAt: overrides?.status === "cancelled" ? new Date() : null,
		rejectedAt: overrides?.status === "rejected" ? new Date() : null,
	});

describe("WorkspaceInvitation.renew", () => {
	test("Should renew a pending invitation when the role is the same", () => {
		const invitation = buildInvitation({ role: "admin", status: "pending" });
		const now = new Date();
		const newHash = "b".repeat(64);

		const result = invitation.renew(newHash, "admin", now);

		expect(result.isSuccess).toBe(true);
		expect(invitation.tokenHash).toBe(newHash);
		expect(invitation.role).toBe("admin");
		expect(invitation.status).toBe("pending");
		expect(invitation.expiresAt.getTime()).toBe(
			now.getTime() + 7 * 24 * 60 * 60 * 1000,
		);
	});

	test("Should fail with INVITATION_CANNOT_CHANGE_ROLE when pending invitation has a different role", () => {
		const invitation = buildInvitation({ role: "admin", status: "pending" });

		const result = invitation.renew("b".repeat(64), "viewer");

		expect(result.isFailure).toBe(true);
		expect(result.error.code).toBe(
			WORKSPACE_ERROR_CODES.INVITATION_CANNOT_CHANGE_ROLE,
		);
		expect(invitation.role).toBe("admin");
		expect(invitation.tokenHash).toBe("a".repeat(64));
	});

	test("Should fail with INVITATION_CANNOT_CHANGE_ROLE when expired pending invitation has a different role", () => {
		const invitation = buildInvitation({
			role: "admin",
			status: "pending",
			expiresAt: new Date(Date.now() - 10_000),
		});

		const result = invitation.renew("b".repeat(64), "technician");

		expect(result.isFailure).toBe(true);
		expect(result.error.code).toBe(
			WORKSPACE_ERROR_CODES.INVITATION_CANNOT_CHANGE_ROLE,
		);
		expect(invitation.role).toBe("admin");
	});

	test("Should update role and createdAt when reissuing a cancelled invitation with a different role", () => {
		const invitation = buildInvitation({ role: "viewer", status: "cancelled" });
		const now = new Date();

		const result = invitation.renew("b".repeat(64), "admin", now);

		expect(result.isSuccess).toBe(true);
		expect(invitation.role).toBe("admin");
		expect(invitation.status).toBe("pending");
		expect(invitation.cancelledAt).toBeNull();
		expect(invitation.createdAt).toEqual(now);
		expect(invitation.tokenHash).toBe("b".repeat(64));
	});

	test("Should update role and createdAt when reissuing a rejected invitation with a different role", () => {
		const invitation = buildInvitation({ role: "viewer", status: "rejected" });
		const now = new Date();

		const result = invitation.renew("b".repeat(64), "technician", now);

		expect(result.isSuccess).toBe(true);
		expect(invitation.role).toBe("technician");
		expect(invitation.status).toBe("pending");
		expect(invitation.rejectedAt).toBeNull();
		expect(invitation.createdAt).toEqual(now);
		expect(invitation.tokenHash).toBe("b".repeat(64));
	});

	test("Should fail with INVITATION_CANNOT_RENEW_NON_PENDING when invitation was accepted", () => {
		const invitation = buildInvitation({ role: "viewer", status: "accepted" });

		const result = invitation.renew("b".repeat(64), "admin");

		expect(result.isFailure).toBe(true);
		expect(result.error.code).toBe(
			WORKSPACE_ERROR_CODES.INVITATION_CANNOT_RENEW_NON_PENDING,
		);
	});

	test("Should fail with INVITATION_INVALID_ROLE when role is owner", () => {
		const invitation = buildInvitation({ role: "viewer", status: "pending" });

		const result = invitation.renew("b".repeat(64), "owner" as InvitationRole);

		expect(result.isFailure).toBe(true);
		expect(result.error.code).toBe(
			WORKSPACE_ERROR_CODES.INVITATION_INVALID_ROLE,
		);
	});
});
