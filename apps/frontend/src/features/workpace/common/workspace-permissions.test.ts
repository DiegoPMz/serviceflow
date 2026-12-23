import { describe, expect, test } from "bun:test";
import { getWorkspacePermissions } from "./workspace-permissions";

describe("getWorkspacePermissions", () => {
	test("should allow owners to manage and delete the workspace", () => {
		const permissions = getWorkspacePermissions("owner");

		expect(permissions.canManageWorkspace).toBe(true);
		expect(permissions.canDeleteWorkspace).toBe(true);
	});

	test("should allow admins to manage the workspace but not delete it", () => {
		const permissions = getWorkspacePermissions("admin");

		expect(permissions.canManageWorkspace).toBe(true);
		expect(permissions.canDeleteWorkspace).toBe(false);
	});

	test("should deny workspace management to technicians and viewers", () => {
		for (const role of ["technician", "viewer"] as const) {
			const permissions = getWorkspacePermissions(role);

			expect(permissions.canManageWorkspace).toBe(false);
			expect(permissions.canDeleteWorkspace).toBe(false);
		}
	});
});
