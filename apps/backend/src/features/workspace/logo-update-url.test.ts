import { describe, expect, mock, test } from "bun:test";
import { seedUser } from "@serviceflow/backend/shared/database/seeds/user.seeds";
import {
	addMember,
	seedWorkspace,
} from "@serviceflow/backend/shared/database/seeds/workspace.seeds";
import type { PublicAssetStorage } from "@serviceflow/backend/shared/object-storage/storage-service";
import { runTestInTransaction } from "@serviceflow/backend/shared/tests";
import { workspaceErrors } from "./common/workspace.errors";
import { workspaceDrizzleRepository } from "./common/workspace-drizzle-repository";
import { LogoUpdateUrlHandler } from "./logo-update-url";

const STORAGE_KEY_REGEX = /^workspaces\/[^/]+\/logo-\d+\.(jpg|png)$/;

const createPublicAssetStorageStub = () => {
	const createUploadPresignedUrl = mock(
		async ({ key }: { key: string }) => `https://upload.test/${key}`,
	);

	const publicAssetStorage: PublicAssetStorage = {
		getPublicUrl: (key) => `https://cdn.test/${key}`,
		getFileBase64: async () => "",
		fileExists: async () => false,
		deleteFile: async () => {},
		createUploadPresignedUrl,
	};

	return { publicAssetStorage, createUploadPresignedUrl };
};

describe("Workspace-LogoUpdateUrl Integration Tests", () => {
	test("Should generate a presigned upload URL when the workspace has a registered logo", async () => {
		await runTestInTransaction(async (tx) => {
			const userId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx, {
				companyLogoKey: "workspaces/legacy/logo-old.png",
			});
			await addMember(tx, { userId, workspaceId });

			const { publicAssetStorage, createUploadPresignedUrl } =
				createPublicAssetStorageStub();

			const result = await LogoUpdateUrlHandler(
				{
					workspaceId,
					mimeType: "image/jpeg",
					fileExtension: "jpg",
				},
				publicAssetStorage,
				workspaceDrizzleRepository(tx),
			);

			expect(result.isSuccess).toBeTrue();
			if (result.isFailure) return;

			expect(result.value.uploadUrl).toBe(
				`https://upload.test/${result.value.workspaceKey}`,
			);
			expect(result.value.workspaceKey).toContain(workspaceId);
			expect(result.value.workspaceKey).toEndWith(".jpg");
			expect(STORAGE_KEY_REGEX.test(result.value.workspaceKey)).toBeTrue();
			expect(createUploadPresignedUrl).toHaveBeenCalledWith({
				key: result.value.workspaceKey,
				contentType: "image/jpeg",
			});
		});
	});

	test("Should return WORKSPACE_NOT_FOUND when the workspace does not exist", async () => {
		await runTestInTransaction(async (tx) => {
			const { publicAssetStorage, createUploadPresignedUrl } =
				createPublicAssetStorageStub();

			const result = await LogoUpdateUrlHandler(
				{
					workspaceId: "non-existent-id",
					mimeType: "image/jpeg",
					fileExtension: "jpg",
				},
				publicAssetStorage,
				workspaceDrizzleRepository(tx),
			);

			expect(result.isFailure).toBeTrue();
			expect(result.error.code).toBe(workspaceErrors.WORKSPACE_NOT_FOUND.code);
			expect(createUploadPresignedUrl).not.toHaveBeenCalled();
		});
	});

	test("Should return LOGO_NOT_REGISTERED when the workspace has no logo", async () => {
		await runTestInTransaction(async (tx) => {
			const userId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);
			await addMember(tx, { userId, workspaceId });

			const { publicAssetStorage, createUploadPresignedUrl } =
				createPublicAssetStorageStub();

			const result = await LogoUpdateUrlHandler(
				{
					workspaceId,
					mimeType: "image/png",
					fileExtension: "png",
				},
				publicAssetStorage,
				workspaceDrizzleRepository(tx),
			);

			expect(result.isFailure).toBeTrue();
			expect(result.error.code).toBe(workspaceErrors.LOGO_NOT_REGISTERED.code);
			expect(createUploadPresignedUrl).not.toHaveBeenCalled();
		});
	});
});
