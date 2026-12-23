import { describe, expect, test } from "bun:test";
import { storageKeys } from "./storage-keys";

describe("storageKeys.isWorkspaceLogoKey", () => {
	const workspaceId = "01H8X5Y9Z0123456789ABCDEF2";

	test("accepts keys generated for the workspace", () => {
		const key = storageKeys.workspaceLogo(workspaceId, "jpg");

		expect(storageKeys.isWorkspaceLogoKey(workspaceId, key)).toBeTrue();
	});

	test("rejects keys generated for another workspace", () => {
		const key = storageKeys.workspaceLogo("01H8X5Y9Z0123456789ABCDEF3", "png");

		expect(storageKeys.isWorkspaceLogoKey(workspaceId, key)).toBeFalse();
	});

	test("rejects keys with a nested path", () => {
		expect(
			storageKeys.isWorkspaceLogoKey(
				workspaceId,
				`workspaces/${workspaceId}/logo-123.jpg/../hidden.jpg`,
			),
		).toBeFalse();
	});

	test("rejects keys with an unsupported extension", () => {
		expect(
			storageKeys.isWorkspaceLogoKey(
				workspaceId,
				`workspaces/${workspaceId}/logo-123.gif`,
			),
		).toBeFalse();
	});

	test("rejects empty keys", () => {
		expect(storageKeys.isWorkspaceLogoKey(workspaceId, "")).toBeFalse();
	});
});
