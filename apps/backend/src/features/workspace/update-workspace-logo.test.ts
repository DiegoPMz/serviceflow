import {
	afterAll,
	afterEach,
	beforeAll,
	describe,
	expect,
	spyOn,
	test,
} from "bun:test";
import {
	DeleteObjectsCommand,
	ListObjectsV2Command,
	PutObjectCommand,
	type S3Client,
} from "@aws-sdk/client-s3";
import { workspaces } from "@serviceflow/backend/shared/database/schema";
import { seedUser } from "@serviceflow/backend/shared/database/seeds/user.seeds";
import {
	addMember,
	seedWorkspace,
} from "@serviceflow/backend/shared/database/seeds/workspace.seeds";
import { storageKeys } from "@serviceflow/backend/shared/object-storage/storage-keys";
import type { PublicAssetStorage } from "@serviceflow/backend/shared/object-storage/storage-service";
import {
	BUCKET_TEST_NAME,
	getTestStorageService,
	runTestInTransaction,
	stopTestContainer,
} from "@serviceflow/backend/shared/tests";
import { eq } from "drizzle-orm";
import { workspaceErrors } from "./common/workspace.errors";
import { workspaceDrizzleRepository } from "./common/workspace-drizzle-repository";
import { updateWorkspaceLogoHandler } from "./update-workspace-logo";

const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);

async function uploadTestFile(
	s3Client: S3Client,
	fileKey: string,
): Promise<void> {
	await s3Client.send(
		new PutObjectCommand({
			Bucket: BUCKET_TEST_NAME,
			Key: fileKey,
			Body: JPEG_BYTES,
			ContentType: "image/jpeg",
		}),
	);
}

describe("Workspace-UpdateLogo Integration Tests", () => {
	let publicAssetStorage: PublicAssetStorage;
	let s3ClientTest: S3Client;

	beforeAll(
		async () => {
			const { publicAssetStorage: testPublicAssetStorage, s3Client } =
				await getTestStorageService();

			publicAssetStorage = testPublicAssetStorage;
			s3ClientTest = s3Client;
		},

		{ timeout: 20000 },
	);

	afterEach(async () => {
		const listObjects = await s3ClientTest.send(
			new ListObjectsV2Command({ Bucket: BUCKET_TEST_NAME }),
		);

		if (!listObjects.Contents || listObjects.Contents.length === 0) {
			return;
		}

		const objectsToDelete = listObjects.Contents.map((object) => ({
			Key: object.Key,
		}));

		await s3ClientTest.send(
			new DeleteObjectsCommand({
				Bucket: BUCKET_TEST_NAME,
				Delete: { Objects: objectsToDelete },
			}),
		);
	});

	afterAll(async () => {
		if (s3ClientTest) {
			await stopTestContainer();
		}
	});

	test("Should replace the logo key, persist it, and delete the previous logo file", async () => {
		await runTestInTransaction(async (tx) => {
			const userId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);
			await addMember(tx, { userId, workspaceId });

			const previousLogoKey = storageKeys.workspaceLogo(workspaceId, "png");
			const newLogoKey = storageKeys.workspaceLogo(workspaceId, "jpg");

			await tx
				.update(workspaces)
				.set({ companyLogoKey: previousLogoKey })
				.where(eq(workspaces.id, workspaceId));

			await uploadTestFile(s3ClientTest, previousLogoKey);
			await uploadTestFile(s3ClientTest, newLogoKey);

			const result = await updateWorkspaceLogoHandler({
				command: { workspaceId, fileKey: newLogoKey },
				workspaceRepository: workspaceDrizzleRepository(tx),
				publicAssetStorage,
			});

			expect(result.isSuccess).toBeTrue();

			const [workspace] = await tx
				.select({ companyLogoKey: workspaces.companyLogoKey })
				.from(workspaces)
				.where(eq(workspaces.id, workspaceId));

			expect(workspace?.companyLogoKey).toBe(newLogoKey);
			expect(await publicAssetStorage.fileExists(newLogoKey)).toBeTrue();
			expect(await publicAssetStorage.fileExists(previousLogoKey)).toBeFalse();
		});
	});

	test("Should succeed when the previous logo file is missing from storage", async () => {
		await runTestInTransaction(async (tx) => {
			const userId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);
			await addMember(tx, { userId, workspaceId });

			const previousLogoKey = storageKeys.workspaceLogo(workspaceId, "png");
			const newLogoKey = storageKeys.workspaceLogo(workspaceId, "jpg");

			await tx
				.update(workspaces)
				.set({ companyLogoKey: previousLogoKey })
				.where(eq(workspaces.id, workspaceId));

			await uploadTestFile(s3ClientTest, newLogoKey);

			const result = await updateWorkspaceLogoHandler({
				command: { workspaceId, fileKey: newLogoKey },
				workspaceRepository: workspaceDrizzleRepository(tx),
				publicAssetStorage,
			});

			expect(result.isSuccess).toBeTrue();
			expect(await publicAssetStorage.fileExists(newLogoKey)).toBeTrue();
		});
	});

	test("Should return WORKSPACE_NOT_FOUND when the workspace does not exist", async () => {
		await runTestInTransaction(async (tx) => {
			const workspaceId = "non-existent-id";
			const fileKey = storageKeys.workspaceLogo(workspaceId, "jpg");
			await uploadTestFile(s3ClientTest, fileKey);

			const result = await updateWorkspaceLogoHandler({
				command: { workspaceId, fileKey },
				workspaceRepository: workspaceDrizzleRepository(tx),
				publicAssetStorage,
			});

			expect(result.isFailure).toBeTrue();
			expect(result.error.code).toBe(workspaceErrors.WORKSPACE_NOT_FOUND.code);
		});
	});

	test("Should return LOGO_NOT_REGISTERED when the workspace has no registered logo", async () => {
		await runTestInTransaction(async (tx) => {
			const userId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);
			await addMember(tx, { userId, workspaceId });

			const fileKey = storageKeys.workspaceLogo(workspaceId, "jpg");
			await uploadTestFile(s3ClientTest, fileKey);

			const result = await updateWorkspaceLogoHandler({
				command: { workspaceId, fileKey },
				workspaceRepository: workspaceDrizzleRepository(tx),
				publicAssetStorage,
			});

			expect(result.isFailure).toBeTrue();
			expect(result.error.code).toBe(workspaceErrors.LOGO_NOT_REGISTERED.code);

			const [workspace] = await tx
				.select({ companyLogoKey: workspaces.companyLogoKey })
				.from(workspaces)
				.where(eq(workspaces.id, workspaceId));

			expect(workspace?.companyLogoKey).toBeNull();
			expect(await publicAssetStorage.fileExists(fileKey)).toBeTrue();
		});
	});

	test("Should return LOGO_FILE_NOT_FOUND when the new logo file does not exist", async () => {
		await runTestInTransaction(async (tx) => {
			const userId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);
			await addMember(tx, { userId, workspaceId });

			const previousLogoKey = storageKeys.workspaceLogo(workspaceId, "png");
			const missingLogoKey = storageKeys.workspaceLogo(workspaceId, "jpg");

			await tx
				.update(workspaces)
				.set({ companyLogoKey: previousLogoKey })
				.where(eq(workspaces.id, workspaceId));

			await uploadTestFile(s3ClientTest, previousLogoKey);

			const result = await updateWorkspaceLogoHandler({
				command: { workspaceId, fileKey: missingLogoKey },
				workspaceRepository: workspaceDrizzleRepository(tx),
				publicAssetStorage,
			});

			expect(result.isFailure).toBeTrue();
			expect(result.error.code).toBe(workspaceErrors.LOGO_FILE_NOT_FOUND.code);

			const [workspace] = await tx
				.select({ companyLogoKey: workspaces.companyLogoKey })
				.from(workspaces)
				.where(eq(workspaces.id, workspaceId));

			expect(workspace?.companyLogoKey).toBe(previousLogoKey);
			expect(await publicAssetStorage.fileExists(previousLogoKey)).toBeTrue();
		});
	});

	test("Should return LOGO_FILE_NOT_FOUND when the fileKey belongs to another workspace", async () => {
		await runTestInTransaction(async (tx) => {
			const userId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);
			const otherWorkspaceId = await seedWorkspace(tx, { name: "Other" });
			await addMember(tx, { userId, workspaceId });

			const previousLogoKey = storageKeys.workspaceLogo(workspaceId, "png");
			const otherWorkspaceFileKey = storageKeys.workspaceLogo(
				otherWorkspaceId,
				"jpg",
			);

			await tx
				.update(workspaces)
				.set({ companyLogoKey: previousLogoKey })
				.where(eq(workspaces.id, workspaceId));

			await uploadTestFile(s3ClientTest, previousLogoKey);
			await uploadTestFile(s3ClientTest, otherWorkspaceFileKey);

			const result = await updateWorkspaceLogoHandler({
				command: { workspaceId, fileKey: otherWorkspaceFileKey },
				workspaceRepository: workspaceDrizzleRepository(tx),
				publicAssetStorage,
			});

			expect(result.isFailure).toBeTrue();
			expect(result.error.code).toBe(workspaceErrors.LOGO_FILE_NOT_FOUND.code);

			const [workspace] = await tx
				.select({ companyLogoKey: workspaces.companyLogoKey })
				.from(workspaces)
				.where(eq(workspaces.id, workspaceId));

			expect(workspace?.companyLogoKey).toBe(previousLogoKey);
			expect(await publicAssetStorage.fileExists(previousLogoKey)).toBeTrue();
			expect(
				await publicAssetStorage.fileExists(otherWorkspaceFileKey),
			).toBeTrue();
		});
	});

	test("Should not delete the logo when the confirmed fileKey is the same as the registered one", async () => {
		await runTestInTransaction(async (tx) => {
			const userId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);
			await addMember(tx, { userId, workspaceId });

			const logoKey = storageKeys.workspaceLogo(workspaceId, "jpg");

			await tx
				.update(workspaces)
				.set({ companyLogoKey: logoKey })
				.where(eq(workspaces.id, workspaceId));

			await uploadTestFile(s3ClientTest, logoKey);

			const result = await updateWorkspaceLogoHandler({
				command: { workspaceId, fileKey: logoKey },
				workspaceRepository: workspaceDrizzleRepository(tx),
				publicAssetStorage,
			});

			expect(result.isSuccess).toBeTrue();
			expect(await publicAssetStorage.fileExists(logoKey)).toBeTrue();
		});
	});

	test("Should persist the new logo even if deleting the previous file fails", async () => {
		await runTestInTransaction(async (tx) => {
			const userId = await seedUser(tx);
			const workspaceId = await seedWorkspace(tx);
			await addMember(tx, { userId, workspaceId });

			const previousLogoKey = storageKeys.workspaceLogo(workspaceId, "png");
			const newLogoKey = storageKeys.workspaceLogo(workspaceId, "jpg");

			await tx
				.update(workspaces)
				.set({ companyLogoKey: previousLogoKey })
				.where(eq(workspaces.id, workspaceId));

			const consoleErrorSpy = spyOn(console, "error").mockImplementation(
				() => {},
			);

			const storageStub: PublicAssetStorage = {
				getPublicUrl: (key) => `https://cdn.test/${key}`,
				getFileBase64: async () => "",
				fileExists: async () => true,
				deleteFile: async () => {
					throw new Error("storage unavailable");
				},
				createUploadPresignedUrl: async () => "",
			};

			try {
				const result = await updateWorkspaceLogoHandler({
					command: { workspaceId, fileKey: newLogoKey },
					workspaceRepository: workspaceDrizzleRepository(tx),
					publicAssetStorage: storageStub,
				});

				expect(result.isSuccess).toBeTrue();

				const [workspace] = await tx
					.select({ companyLogoKey: workspaces.companyLogoKey })
					.from(workspaces)
					.where(eq(workspaces.id, workspaceId));

				expect(workspace?.companyLogoKey).toBe(newLogoKey);
				expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
			} finally {
				consoleErrorSpy.mockRestore();
			}
		});
	});
});
