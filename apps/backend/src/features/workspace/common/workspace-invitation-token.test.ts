import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import {
	generateWorkspaceInvitationToken,
	hashWorkspaceInvitationToken,
} from "./workspace-invitation-token";

describe("Workspace invitation token utilities", () => {
	test("Should hash a token using SHA-256 in lowercase hexadecimal", () => {
		expect(hashWorkspaceInvitationToken("abc")).toBe(
			"ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
		);
	});

	test("Should match node crypto SHA-256 output", () => {
		const token = generateWorkspaceInvitationToken();
		const expected = createHash("sha256").update(token).digest("hex");

		expect(hashWorkspaceInvitationToken(token)).toBe(expected);
		expect(hashWorkspaceInvitationToken(token)).toHaveLength(64);
	});

	test("Should generate URL-safe tokens of 21 characters", () => {
		const first = generateWorkspaceInvitationToken();
		const second = generateWorkspaceInvitationToken();

		expect(first).toHaveLength(21);
		expect(first).toMatch(/^[A-Za-z0-9_-]+$/);
		expect(first).not.toBe(second);
	});
});
