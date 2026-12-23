import { describe, expect, test } from "bun:test";
import type { DatabaseClient } from "@serviceflow/backend/shared/database";
import { workspaces } from "@serviceflow/backend/shared/database";
import { seedUser } from "@serviceflow/backend/shared/database/seeds/user.seeds";
import {
	addMember,
	seedWorkspace,
} from "@serviceflow/backend/shared/database/seeds/workspace.seeds";
import { runTestInTransaction } from "@serviceflow/backend/shared/tests";
import { eq } from "drizzle-orm";
import { ulid } from "ulidx";
import { workspaceErrors } from "./common/workspace.errors";
import { workspaceDrizzleRepository } from "./common/workspace-drizzle-repository";
import {
	type UpdateWorkspaceCommand,
	updateWorkspaceHandler,
} from "./update-workspace";

const companyDetails = {
	name: "Nueva Empresa",
	phone: "5512345678",
	email: "Nuevo@Empresa.com",
	address: "Nueva Dirección 123",
};

const buildHandler = (tx: DatabaseClient, command: UpdateWorkspaceCommand) =>
	updateWorkspaceHandler({
		command,
		workspaceRepository: workspaceDrizzleRepository(tx),
	});

describe("Update-Workspace Integration Tests", () => {
	test("Should update workspace and company details while preserving the logo", async () => {
		await runTestInTransaction(async (tx) => {
			const userId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx, {
				name: "Nombre anterior",
				companyLogoKey: "logos/anterior.png",
			});
			await addMember(tx, { userId, workspaceId, role: "owner" });

			const result = await buildHandler(tx, {
				workspaceId,
				workspaceName: "  Nombre nuevo  ",
				companyDetails,
			});

			expect(result.isSuccess).toBe(true);

			const workspace = await tx
				.select()
				.from(workspaces)
				.where(eq(workspaces.id, workspaceId))
				.get();

			expect(workspace?.name).toBe("Nombre nuevo");
			expect(workspace?.companyName).toBe("Nueva Empresa");
			expect(workspace?.companyPhone).toBe("5512345678");
			expect(workspace?.companyEmail).toBe("nuevo@empresa.com");
			expect(workspace?.companyAddress).toBe("Nueva Dirección 123");
			expect(workspace?.companyLogoKey).toBe("logos/anterior.png");
		});
	});

	test("Should return WORKSPACE_NOT_FOUND when the workspace does not exist", async () => {
		await runTestInTransaction(async (tx) => {
			const result = await buildHandler(tx, {
				workspaceId: ulid(),
				workspaceName: "No existe",
				companyDetails,
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(workspaceErrors.WORKSPACE_NOT_FOUND.code);
		});
	});

	test("Should return company validation errors without persisting changes", async () => {
		await runTestInTransaction(async (tx) => {
			const userId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx, {
				name: "Nombre anterior",
			});
			await addMember(tx, { userId, workspaceId, role: "owner" });

			const result = await buildHandler(tx, {
				workspaceId,
				workspaceName: "Nombre nuevo",
				companyDetails: {
					...companyDetails,
					email: "correo-invalido",
				},
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(
				workspaceErrors.WORKSPACE_COMPANY_EMAIL_INVALID.code,
			);

			const workspace = await tx
				.select()
				.from(workspaces)
				.where(eq(workspaces.id, workspaceId))
				.get();

			expect(workspace?.name).toBe("Nombre anterior");
		});
	});
});
