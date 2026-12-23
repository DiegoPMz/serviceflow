import { describe, expect, test } from "bun:test";
import type { DatabaseClient } from "@serviceflow/backend/shared/database";
import { seedUser } from "@serviceflow/backend/shared/database/seeds/user.seeds";
import {
	addMember,
	seedWorkspace,
} from "@serviceflow/backend/shared/database/seeds/workspace.seeds";
import type { PublicAssetStorage } from "@serviceflow/backend/shared/object-storage/storage-service";
import { runTestInTransaction } from "@serviceflow/backend/shared/tests";
import { ulid } from "ulidx";
import { workspaceErrors } from "./common/workspace.errors";
import { workspaceDrizzleRepository } from "./common/workspace-drizzle-repository";
import { getWorkspaceSettingsHandler } from "./get-workspace-settings";

const publicAssetStorageStub: PublicAssetStorage = {
	getPublicUrl: (key) => `https://cdn.tecnofix.test/${key}`,
	getFileBase64: async () => "",
	fileExists: async () => false,
	deleteFile: async () => {},
	createUploadPresignedUrl: async () => "",
};

const buildHandler = (tx: DatabaseClient, workspaceId: string) =>
	getWorkspaceSettingsHandler({
		query: { workspaceId },
		workspaceRepository: workspaceDrizzleRepository(tx),
		publicAssetStorage: publicAssetStorageStub,
	});

describe("Get-Workspace-Settings Integration Tests", () => {
	test("Should return settings with company details and logoUrl", async () => {
		await runTestInTransaction(async (tx) => {
			const workspaceId = await seedWorkspace(tx, {
				name: "Taller Central",
				companyName: "Taller Central SA",
				companyPhone: "5512345678",
				companyEmail: "contacto@taller.mx",
				companyAddress: "Calle 123",
				companyLogoKey: "logos/taller.png",
			});
			const userId = await seedUser(tx);
			await addMember(tx, {
				userId,
				workspaceId,
				role: "owner",
			});

			const result = await buildHandler(tx, workspaceId);

			expect(result.isSuccess).toBe(true);
			expect(result.value).toEqual({
				id: workspaceId,
				name: "Taller Central",
				logoUrl: "https://cdn.tecnofix.test/logos/taller.png",
				company: {
					name: "Taller Central SA",
					phone: "5512345678",
					email: "contacto@taller.mx",
					address: "Calle 123",
				},
			});
		});
	});

	test("Should return WORKSPACE_NOT_FOUND when the workspace does not exist", async () => {
		await runTestInTransaction(async (tx) => {
			const result = await buildHandler(tx, ulid());

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(workspaceErrors.WORKSPACE_NOT_FOUND.code);
		});
	});
});
