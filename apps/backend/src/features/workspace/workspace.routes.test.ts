/** biome-ignore-all lint/suspicious/noExplicitAny: <Just for testing porpuses> */

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { Result } from "@serviceflow/backend/shared/result";
import Elysia from "elysia";
import { workspaceErrors } from "./common/workspace.errors";
import { Workspace } from "./common/workspace.model";
import { workspaceInvitationErrors } from "./common/workspace-invitation.errors";
import { WorkspaceInvitation } from "./common/workspace-invitation.model";
import { workspaceMemberErrors } from "./common/workspace-member.errors";
import {
	WORKSPACE_ROLES,
	WorkspaceMember,
} from "./common/workspace-member.model";
import { type WorkspaceDependencies, workspaceRoutes } from "./index";

const mockUserId = "01H8X5Y9Z0123456789ABCDEF1";

const mockAuthPlugin = new Elysia({ name: "mock-auth" }).derive(
	{ as: "global" },
	() => ({
		auth: {
			userId: mockUserId,
		},
	}),
);

describe("Workspace HTTP Routes - Unit Tests", () => {
	let mockDeps: WorkspaceDependencies;

	beforeEach(() => {
		mock.restore();

		mockDeps = {
			publicAssetStorage: {} as any,
			mailService: {} as any,
			workspaceRepository: {
				save: mock(() => Promise.resolve()),
			} as any,
			workspaceInvitationRepository: {} as any,
			memberRepository: {} as any,
			workspaceAuthorization: {
				excecute: mock(() => Promise.resolve(Result.success(true))),
			} as any,
			unitOfWork: {} as any,
			userRepository: {} as any,
			appUrl: "https://app.test.com",
			db: {} as any,
			realtimePublisher: {
				publish: mock(() => Promise.resolve()),
			},
			realtimeConnections: {
				register: mock(() => {}),
				unregister: mock(() => {}),
				closeUser: mock(() => {}),
			},
		};
	});

	const createTestApp = () =>
		new Elysia().use(workspaceRoutes(mockAuthPlugin as any, mockDeps));

	// =========================================================================
	// 1. POST /v1/workspaces
	// =========================================================================
	describe("POST /v1/workspaces", () => {
		test("should return 422 when the request body is invalid (e.g., empty workspace name)", async () => {
			const app = createTestApp();

			const response = await app.handle(
				new Request("http://localhost/v1/workspaces", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						workspaceName: "",
						companyDetails: {
							name: " ",
							phone: " ",
							email: " ",
							address: " ",
						},
					}),
				}),
			);

			expect(response.status).toBe(422);
		});

		test("should return 201 Created when the workspace is successfully created", async () => {
			const app = createTestApp();

			const validPayload = {
				workspaceName: "Acme Software HQ",
				companyDetails: {
					name: "Acme Corporation LLC",
					phone: "5512345679",
					email: "contact@acme.com",
					address: "123 Innovation Way, Suite 100, San Francisco, CA",
				},
			};

			const response = await app.handle(
				new Request("http://localhost/v1/workspaces", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(validPayload),
				}),
			);

			expect(response.status).toBe(201);

			const body = await response.json();
			expect(body).toHaveProperty("workspaceId");
		});
	});

	// =========================================================================
	// 2. GET /v1/workspaces
	// =========================================================================
	describe("GET /v1/workspaces", () => {
		test("should return 422 when query parameters are invalid (e.g., limit > 100)", async () => {
			const app = createTestApp();

			const response = await app.handle(
				new Request("http://localhost/v1/workspaces?limit=500", {
					method: "GET",
				}),
			);

			expect(response.status).toBe(422);
		});
	});

	// =========================================================================
	// 4. POST /v1/workspaces/:workspaceId/logo/upload-url
	// =========================================================================
	describe("POST /v1/workspaces/:workspaceId/logo/upload-url", () => {
		const validWorkspaceId = "01H8X5Y9Z0123456789ABCDEF2";

		test("should return 403 if user is a member but lacks required roles (e.g., viewer trying to upload logo)", async () => {
			mockDeps.workspaceAuthorization.excecute = mock(() =>
				Promise.resolve(
					Result.failure<WorkspaceMember>(
						workspaceMemberErrors.INSUFFICIENT_PERMISSIONS,
					),
				),
			);

			const app = createTestApp();
			const response = await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/logo/upload-url`,
					{
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							mimeType: "image/png",
							fileExtension: "png",
						}),
					},
				),
			);

			expect(mockDeps.workspaceAuthorization.excecute).toHaveBeenCalledWith({
				workspaceId: validWorkspaceId,
				userId: mockUserId,
				requiredRoles: [WORKSPACE_ROLES.OWNER, WORKSPACE_ROLES.ADMIN],
			});

			expect(response.status).toBe(403);
		});

		test("should deny access and return an error if workspace authorization fails", async () => {
			mockDeps.workspaceAuthorization.excecute = mock(() =>
				Promise.resolve(
					Result.failure<WorkspaceMember>(workspaceMemberErrors.NOT_A_MEMBER),
				),
			);

			const app = createTestApp();

			const response = await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/logo/upload-url`,
					{
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							mimeType: "image/png",
							fileExtension: "png",
						}),
					},
				),
			);

			expect(mockDeps.workspaceAuthorization.excecute).toHaveBeenCalledWith({
				workspaceId: validWorkspaceId,
				userId: mockUserId,
				requiredRoles: [WORKSPACE_ROLES.OWNER, WORKSPACE_ROLES.ADMIN],
			});

			expect(response.status).toBe(
				workspaceMemberErrors.NOT_A_MEMBER.statusCode,
			);
		});

		test("should return 422 if body validation fails due to an unsupported mimeType", async () => {
			const app = createTestApp();

			const response = await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/logo/upload-url`,
					{
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							mimeType: "text/plain",
							fileExtension: "txt",
						}),
					},
				),
			);

			expect(response.status).toBe(422);
		});
	});

	// =========================================================================
	// 4b. POST /v1/workspaces/:workspaceId/logo/update-url
	// =========================================================================
	describe("POST /v1/workspaces/:workspaceId/logo/update-url", () => {
		const validWorkspaceId = "01H8X5Y9Z0123456789ABCDEF2";

		const reconstituteWorkspace = (logoKey: string | null) =>
			Workspace.reconstitute({
				id: validWorkspaceId,
				name: "Taller Central",
				createdAt: new Date("2024-01-01T00:00:00.000Z"),
				updatedAt: new Date("2024-01-02T00:00:00.000Z"),
				orderCount: 0,
				prefix: "ABCD",
				ownerId: mockUserId,
				workspaceCompany: {
					name: "Taller Central SA",
					phone: "5512345678",
					email: "contacto@taller.mx",
					address: "Calle 123",
					logoKey,
				},
			});

		const buildRequest = (
			body: unknown = { mimeType: "image/png", fileExtension: "png" },
		) =>
			new Request(
				`http://localhost/v1/workspaces/${validWorkspaceId}/logo/update-url`,
				{
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(body),
				},
			);

		test("should return 403 when the user lacks the required roles", async () => {
			mockDeps.workspaceAuthorization.excecute = mock(() =>
				Promise.resolve(
					Result.failure<WorkspaceMember>(
						workspaceMemberErrors.INSUFFICIENT_PERMISSIONS,
					),
				),
			);

			const app = createTestApp();
			const response = await app.handle(buildRequest());

			expect(mockDeps.workspaceAuthorization.excecute).toHaveBeenCalledWith({
				workspaceId: validWorkspaceId,
				userId: mockUserId,
				requiredRoles: [WORKSPACE_ROLES.OWNER, WORKSPACE_ROLES.ADMIN],
			});
			expect(response.status).toBe(403);
		});

		test("should return 422 when the body is invalid", async () => {
			const app = createTestApp();
			const response = await app.handle(
				buildRequest({ mimeType: "text/plain", fileExtension: "txt" }),
			);

			expect(response.status).toBe(422);
		});

		test("should return LOGO_NOT_REGISTERED when the workspace has no logo", async () => {
			mockDeps.workspaceRepository = {
				getById: mock(() => Promise.resolve(reconstituteWorkspace(null))),
			} as any;
			const createUploadPresignedUrl = mock(async () => "");
			mockDeps.publicAssetStorage = {
				createUploadPresignedUrl,
			} as any;

			const app = createTestApp();
			const response = await app.handle(buildRequest());

			expect(response.status).toBe(
				workspaceErrors.LOGO_NOT_REGISTERED.statusCode,
			);
			expect((await response.json()).code).toBe(
				workspaceErrors.LOGO_NOT_REGISTERED.code,
			);
			expect(createUploadPresignedUrl).not.toHaveBeenCalled();
		});

		test("should return 200 with the upload URL when the workspace has a logo", async () => {
			mockDeps.workspaceRepository = {
				getById: mock(() =>
					Promise.resolve(
						reconstituteWorkspace(
							`workspaces/${validWorkspaceId}/logo-100.png`,
						),
					),
				),
			} as any;
			mockDeps.publicAssetStorage = {
				createUploadPresignedUrl: mock(
					async ({ key }: { key: string }) => `https://upload.test/${key}`,
				),
			} as any;

			const app = createTestApp();
			const response = await app.handle(buildRequest());

			expect(response.status).toBe(200);

			const body = await response.json();
			expect(body.workspaceKey).toContain(validWorkspaceId);
			expect(body.workspaceKey).toEndWith(".png");
			expect(body.uploadUrl).toBe(`https://upload.test/${body.workspaceKey}`);
		});
	});

	// =========================================================================
	// 4c. PATCH /v1/workspaces/:workspaceId/logo
	// =========================================================================
	describe("PATCH /v1/workspaces/:workspaceId/logo", () => {
		const validWorkspaceId = "01H8X5Y9Z0123456789ABCDEF2";
		const previousLogoKey = `workspaces/${validWorkspaceId}/logo-100.png`;
		const newLogoKey = `workspaces/${validWorkspaceId}/logo-200.jpg`;

		const reconstituteWorkspace = (logoKey: string | null) =>
			Workspace.reconstitute({
				id: validWorkspaceId,
				name: "Taller Central",
				createdAt: new Date("2024-01-01T00:00:00.000Z"),
				updatedAt: new Date("2024-01-02T00:00:00.000Z"),
				orderCount: 0,
				prefix: "ABCD",
				ownerId: mockUserId,
				workspaceCompany: {
					name: "Taller Central SA",
					phone: "5512345678",
					email: "contacto@taller.mx",
					address: "Calle 123",
					logoKey,
				},
			});

		const buildRequest = (body: unknown = { fileKey: newLogoKey }) =>
			new Request(`http://localhost/v1/workspaces/${validWorkspaceId}/logo`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(body),
			});

		test("should return 403 when the user lacks the required roles", async () => {
			mockDeps.workspaceAuthorization.excecute = mock(() =>
				Promise.resolve(
					Result.failure<WorkspaceMember>(
						workspaceMemberErrors.INSUFFICIENT_PERMISSIONS,
					),
				),
			);

			const app = createTestApp();
			const response = await app.handle(buildRequest());

			expect(mockDeps.workspaceAuthorization.excecute).toHaveBeenCalledWith({
				workspaceId: validWorkspaceId,
				userId: mockUserId,
				requiredRoles: [WORKSPACE_ROLES.OWNER, WORKSPACE_ROLES.ADMIN],
			});
			expect(response.status).toBe(403);
		});

		test("should return 422 when the fileKey is empty", async () => {
			const app = createTestApp();
			const response = await app.handle(buildRequest({ fileKey: "" }));

			expect(response.status).toBe(422);
		});

		test("should return LOGO_NOT_REGISTERED when the workspace has no logo", async () => {
			const update = mock(() => Promise.resolve());
			mockDeps.workspaceRepository = {
				getById: mock(() => Promise.resolve(reconstituteWorkspace(null))),
				update,
			} as any;
			const deleteFile = mock(async () => {});
			mockDeps.publicAssetStorage = {
				fileExists: mock(async () => true),
				deleteFile,
			} as any;

			const app = createTestApp();
			const response = await app.handle(buildRequest());

			expect(response.status).toBe(
				workspaceErrors.LOGO_NOT_REGISTERED.statusCode,
			);
			expect((await response.json()).code).toBe(
				workspaceErrors.LOGO_NOT_REGISTERED.code,
			);
			expect(update).not.toHaveBeenCalled();
			expect(deleteFile).not.toHaveBeenCalled();
		});

		test("should return 200 and replace the logo when the file belongs to the workspace", async () => {
			const workspace = reconstituteWorkspace(previousLogoKey);
			const update = mock(() => Promise.resolve());
			const deleteFile = mock(async () => {});
			mockDeps.workspaceRepository = {
				getById: mock(() => Promise.resolve(workspace)),
				update,
			} as any;
			mockDeps.publicAssetStorage = {
				fileExists: mock(async () => true),
				deleteFile,
			} as any;

			const app = createTestApp();
			const response = await app.handle(buildRequest());

			expect(response.status).toBe(200);
			expect(workspace.company.logoKey).toBe(newLogoKey);
			expect(update).toHaveBeenCalledTimes(1);
			expect(deleteFile).toHaveBeenCalledWith(previousLogoKey);
		});

		test("should return LOGO_FILE_NOT_FOUND when the fileKey belongs to another workspace", async () => {
			const update = mock(() => Promise.resolve());
			const deleteFile = mock(async () => {});
			mockDeps.workspaceRepository = {
				getById: mock(() =>
					Promise.resolve(reconstituteWorkspace(previousLogoKey)),
				),
				update,
			} as any;
			mockDeps.publicAssetStorage = {
				fileExists: mock(async () => true),
				deleteFile,
			} as any;

			const app = createTestApp();
			const response = await app.handle(
				buildRequest({
					fileKey: "workspaces/01H8X5Y9Z0123456789ABCDEF3/logo-300.jpg",
				}),
			);

			expect(response.status).toBe(
				workspaceErrors.LOGO_FILE_NOT_FOUND.statusCode,
			);
			expect((await response.json()).code).toBe(
				workspaceErrors.LOGO_FILE_NOT_FOUND.code,
			);
			expect(update).not.toHaveBeenCalled();
			expect(deleteFile).not.toHaveBeenCalled();
		});
	});

	// =========================================================================
	// 5. POST /v1/workspaces/:workspaceId/invitations
	// =========================================================================
	describe("POST /v1/workspaces/:workspaceId/invitations", () => {
		const validWorkspaceId = "01H8X5Y9Z0123456789ABCDEF2";

		test("should return 422 when attempting to invite a user with the 'owner' role", async () => {
			const app = createTestApp();

			const response = await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/invitations`,
					{
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							email: "test@example.com",
							role: "owner",
						}),
					},
				),
			);

			expect(response.status).toBe(422);
		});
	});

	// =========================================================================
	// 6. GET /v1/workspaces/:workspaceId/invitations
	// =========================================================================
	describe("GET /v1/workspaces/:workspaceId/invitations", () => {
		const validWorkspaceId = "01H8X5Y9Z0123456789ABCDEF2";

		test("should return 422 when query parameters are invalid (e.g., limit > 100)", async () => {
			const app = createTestApp();

			const response = await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/invitations?limit=500`,
					{ method: "GET" },
				),
			);

			expect(response.status).toBe(422);
		});

		test("should return 403 when the user lacks the required roles", async () => {
			mockDeps.workspaceAuthorization.excecute = mock(() =>
				Promise.resolve(
					Result.failure<WorkspaceMember>(
						workspaceMemberErrors.INSUFFICIENT_PERMISSIONS,
					),
				),
			);

			const app = createTestApp();
			const response = await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/invitations`,
					{ method: "GET" },
				),
			);

			expect(mockDeps.workspaceAuthorization.excecute).toHaveBeenCalledWith({
				workspaceId: validWorkspaceId,
				userId: mockUserId,
				requiredRoles: [WORKSPACE_ROLES.OWNER, WORKSPACE_ROLES.ADMIN],
			});

			expect(response.status).toBe(403);
		});

		test("should return 200 with the paginated invitations when authorized", async () => {
			const paginatedResponse = {
				items: [
					{
						tokenHash: "a".repeat(64),
						email: "invitee@example.com",
						role: "technician",
						status: "pending",
						issuedAt: "2024-01-01T00:00:00.000Z",
					},
				],
				cursor: null,
				hasNextPage: false,
			};

			mockDeps.workspaceInvitationRepository = {
				getAllPaginated: mock(() => Promise.resolve(paginatedResponse)),
			} as any;

			const app = createTestApp();
			const response = await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/invitations?limit=20`,
					{ method: "GET" },
				),
			);

			expect(response.status).toBe(200);

			const body = await response.json();
			expect(body).toEqual(paginatedResponse);
			expect(
				mockDeps.workspaceInvitationRepository.getAllPaginated,
			).toHaveBeenCalled();
		});
	});

	// =========================================================================
	// 7. GET /v1/workspaces/:workspaceId/members
	// =========================================================================
	describe("GET /v1/workspaces/:workspaceId/members", () => {
		const validWorkspaceId = "01H8X5Y9Z0123456789ABCDEF2";

		const paginatedResponse = {
			items: [
				{
					userId: "01H8X5Y9Z0123456789ABCDEF3",
					name: "Ana",
					lastName: "López",
					email: "ana@example.com",
					pictureUrl: null,
					role: "technician",
					joinedAt: "2024-01-01T00:00:00.000Z",
				},
			],
			cursor: null,
			hasNextPage: false,
		};

		test("should return 422 when query parameters are invalid (e.g., limit > 100)", async () => {
			const app = createTestApp();

			const response = await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/members?limit=500`,
					{ method: "GET" },
				),
			);

			expect(response.status).toBe(422);
		});

		test("should return 422 when orderBy is not supported", async () => {
			const app = createTestApp();

			const response = await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/members?orderBy=role`,
					{ method: "GET" },
				),
			);

			expect(response.status).toBe(422);
		});

		test("should return 404 when the user is not a member of the workspace", async () => {
			mockDeps.workspaceAuthorization.excecute = mock(() =>
				Promise.resolve(
					Result.failure<WorkspaceMember>(workspaceMemberErrors.NOT_A_MEMBER),
				),
			);

			const app = createTestApp();
			const response = await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/members`,
					{ method: "GET" },
				),
			);

			expect(mockDeps.workspaceAuthorization.excecute).toHaveBeenCalledWith({
				workspaceId: validWorkspaceId,
				userId: mockUserId,
				requiredRoles: [
					WORKSPACE_ROLES.OWNER,
					WORKSPACE_ROLES.ADMIN,
					WORKSPACE_ROLES.TECHNICIAN,
					WORKSPACE_ROLES.VIEWER,
				],
			});
			expect(response.status).toBe(
				workspaceMemberErrors.NOT_A_MEMBER.statusCode,
			);
		});

		test("should return 200 with role and joinedAt for any workspace role", async () => {
			mockDeps.memberRepository = {
				getAllPaginated: mock(() => Promise.resolve(paginatedResponse)),
			} as any;

			const app = createTestApp();
			const response = await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/members`,
					{ method: "GET" },
				),
			);

			expect(response.status).toBe(200);

			const body = await response.json();
			expect(body).toEqual(paginatedResponse);
			expect(body.items[0].role).toBe("technician");
			expect(body.items[0].joinedAt).toBeDefined();
			expect(mockDeps.memberRepository.getAllPaginated).toHaveBeenCalledWith({
				workspaceId: validWorkspaceId,
				limit: 20,
				orderBy: "joinedAt",
				direction: "desc",
				search: undefined,
				cursor: undefined,
			});
		});

		test("should propagate search and sorting query params", async () => {
			mockDeps.memberRepository = {
				getAllPaginated: mock(() => Promise.resolve(paginatedResponse)),
			} as any;

			const app = createTestApp();
			await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/members?limit=5&orderBy=name&direction=asc&search=ana`,
					{ method: "GET" },
				),
			);

			expect(mockDeps.memberRepository.getAllPaginated).toHaveBeenCalledWith({
				workspaceId: validWorkspaceId,
				limit: 5,
				orderBy: "name",
				direction: "asc",
				search: "ana",
				cursor: undefined,
			});
		});

		test("should return 400 when the cursor belongs to another workspace", async () => {
			mockDeps.memberRepository = {
				getAllPaginated: mock(() => Promise.resolve(paginatedResponse)),
			} as any;

			const cursor = Buffer.from(
				JSON.stringify({
					workspaceId: "01H8X5Y9Z0123456789ABCDEF9",
					orderBy: "joinedAt",
					direction: "desc",
					value: Date.now(),
					id: "01H8X5Y9Z0123456789ABCDEF3",
				}),
			).toString("base64");

			const app = createTestApp();
			const response = await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/members?cursor=${encodeURIComponent(cursor)}`,
					{ method: "GET" },
				),
			);

			expect(response.status).toBe(400);
			const body = await response.json();
			expect(body.code).toBe("PAGINATION_CURSOR_INVALID");
			expect(mockDeps.memberRepository.getAllPaginated).not.toHaveBeenCalled();
		});
	});

	// =========================================================================
	// 8. POST /v1/workspaces/invitations/:token/accept
	// =========================================================================
	describe("POST /v1/workspaces/invitations/:token/accept", () => {
		test("should return 404 for missing or malformed invitation tokens in the URL", async () => {
			const app = createTestApp();

			const response = await app.handle(
				new Request("http://localhost/v1/workspaces/invitations//accept", {
					method: "POST",
				}),
			);

			expect(response.status).toBe(404);
		});
	});

	// =========================================================================
	// 7. PATCH /v1/workspaces/:workspaceId/invitations/:tokenHash
	// =========================================================================
	describe("PATCH /v1/workspaces/:workspaceId/invitations/:tokenHash", () => {
		const validWorkspaceId = "01H8X5Y9Z0123456789ABCDEF2";
		const validTokenHash = "a".repeat(64);

		const cancelInvitation = (
			workspaceId = validWorkspaceId,
			tokenHash = validTokenHash,
		) =>
			new Request(
				`http://localhost/v1/workspaces/${workspaceId}/invitations/${tokenHash}`,
				{ method: "PATCH" },
			);

		const reconstituteInvitation = (overrides: Record<string, unknown> = {}) =>
			WorkspaceInvitation.reconstitute({
				id: "01H8X5Y9Z0123456789ABCDEF3",
				tokenHash: validTokenHash,
				workspaceId: validWorkspaceId,
				role: "viewer",
				email: "invitee@example.com",
				expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
				createdAt: new Date(),
				expirationDays: 7,
				emailId: "resend-msg-1",
				status: "pending",
				acceptedAt: null,
				cancelledAt: null,
				rejectedAt: null,
				...overrides,
			});

		test("should return 404 for an empty token hash in the URL", async () => {
			const app = createTestApp();
			const response = await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/invitations/`,
					{ method: "PATCH" },
				),
			);

			expect(response.status).toBe(404);
		});

		test("should return 422 when the token hash has an invalid format", async () => {
			const app = createTestApp();
			const response = await app.handle(
				cancelInvitation(validWorkspaceId, "invitation-token-123"),
			);

			expect(response.status).toBe(422);
		});

		test("should return 422 when the workspace id is invalid", async () => {
			const app = createTestApp();
			const response = await app.handle(cancelInvitation("invalid-id"));

			expect(response.status).toBe(422);
		});

		test("should return 403 when the user lacks the required roles", async () => {
			mockDeps.workspaceAuthorization.excecute = mock(() =>
				Promise.resolve(
					Result.failure<WorkspaceMember>(
						workspaceMemberErrors.INSUFFICIENT_PERMISSIONS,
					),
				),
			);

			const app = createTestApp();
			const response = await app.handle(cancelInvitation());

			expect(mockDeps.workspaceAuthorization.excecute).toHaveBeenCalledWith({
				workspaceId: validWorkspaceId,
				userId: mockUserId,
				requiredRoles: [WORKSPACE_ROLES.OWNER, WORKSPACE_ROLES.ADMIN],
			});

			expect(response.status).toBe(403);
		});

		test("should return 404 when the user is not a member of the workspace", async () => {
			mockDeps.workspaceAuthorization.excecute = mock(() =>
				Promise.resolve(
					Result.failure<WorkspaceMember>(workspaceMemberErrors.NOT_A_MEMBER),
				),
			);

			const app = createTestApp();
			const response = await app.handle(cancelInvitation());

			expect(response.status).toBe(
				workspaceMemberErrors.NOT_A_MEMBER.statusCode,
			);
		});

		test("should return 404 when the invitation is not found", async () => {
			mockDeps.workspaceInvitationRepository = {
				findByTokenHash: mock(() => Promise.resolve(null)),
				updateIfPending: mock(() => Promise.resolve(true)),
			} as any;

			const app = createTestApp();
			const response = await app.handle(cancelInvitation());

			expect(response.status).toBe(
				workspaceInvitationErrors.NOT_FOUND.statusCode,
			);
			expect(
				mockDeps.workspaceInvitationRepository.updateIfPending,
			).not.toHaveBeenCalled();
		});

		test("should return 400 when the invitation cannot be cancelled", async () => {
			mockDeps.workspaceInvitationRepository = {
				findByTokenHash: mock(() =>
					Promise.resolve(reconstituteInvitation({ status: "accepted" })),
				),
				updateIfPending: mock(() => Promise.resolve(true)),
			} as any;

			const app = createTestApp();
			const response = await app.handle(cancelInvitation());

			expect(response.status).toBe(
				workspaceInvitationErrors.CANNOT_CANCEL_ACCEPTED.statusCode,
			);
			expect(
				mockDeps.workspaceInvitationRepository.updateIfPending,
			).not.toHaveBeenCalled();
		});

		test("should return 409 when the invitation state changed before cancelling", async () => {
			mockDeps.workspaceInvitationRepository = {
				findByTokenHash: mock(() => Promise.resolve(reconstituteInvitation())),
				updateIfPending: mock(() => Promise.resolve(false)),
			} as any;

			const app = createTestApp();
			const response = await app.handle(cancelInvitation());

			expect(response.status).toBe(
				workspaceInvitationErrors.STATE_CHANGED.statusCode,
			);
		});

		test("should return 200 when the invitation is successfully cancelled", async () => {
			mockDeps.workspaceInvitationRepository = {
				findByTokenHash: mock(() => Promise.resolve(reconstituteInvitation())),
				updateIfPending: mock(() => Promise.resolve(true)),
			} as any;
			mockDeps.mailService = {
				cancelInvitationEmail: mock(() => Promise.resolve()),
			} as any;

			const app = createTestApp();
			const response = await app.handle(cancelInvitation());

			expect(response.status).toBe(200);

			expect(
				mockDeps.workspaceInvitationRepository.updateIfPending,
			).toHaveBeenCalled();
			expect(mockDeps.mailService.cancelInvitationEmail).toHaveBeenCalledWith(
				"resend-msg-1",
			);
		});
	});

	// =========================================================================
	// 8. PATCH /v1/workspaces/:workspaceId/members/:memberId
	// =========================================================================
	describe("PATCH /v1/workspaces/:workspaceId/members/:memberId", () => {
		const validWorkspaceId = "01H8X5Y9Z0123456789ABCDEF2";
		const validMemberId = "01H8X5Y9Z0123456789ABCDEF3";

		const patchRole = (body: unknown, memberId = validMemberId) =>
			new Request(
				`http://localhost/v1/workspaces/${validWorkspaceId}/members/${memberId}`,
				{
					method: "PATCH",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(body),
				},
			);

		test("should return 422 when the body role is invalid (e.g., owner)", async () => {
			const app = createTestApp();

			const response = await app.handle(patchRole({ role: "owner" }));

			expect(response.status).toBe(422);
		});

		test("should return 422 when the body role is missing", async () => {
			const app = createTestApp();

			const response = await app.handle(patchRole({}));

			expect(response.status).toBe(422);
		});

		test("should return 403 when the user lacks the required roles", async () => {
			mockDeps.workspaceAuthorization.excecute = mock(() =>
				Promise.resolve(
					Result.failure<WorkspaceMember>(
						workspaceMemberErrors.INSUFFICIENT_PERMISSIONS,
					),
				),
			);

			const app = createTestApp();
			const response = await app.handle(patchRole({ role: "admin" }));

			expect(mockDeps.workspaceAuthorization.excecute).toHaveBeenCalledWith({
				workspaceId: validWorkspaceId,
				userId: mockUserId,
				requiredRoles: [WORKSPACE_ROLES.OWNER, WORKSPACE_ROLES.ADMIN],
			});

			expect(response.status).toBe(403);
		});

		test("should return 404 when the user is not a member of the workspace", async () => {
			mockDeps.workspaceAuthorization.excecute = mock(() =>
				Promise.resolve(
					Result.failure<WorkspaceMember>(workspaceMemberErrors.NOT_A_MEMBER),
				),
			);

			const app = createTestApp();
			const response = await app.handle(patchRole({ role: "admin" }));

			expect(response.status).toBe(
				workspaceMemberErrors.NOT_A_MEMBER.statusCode,
			);
		});

		test("should return 200 when the member role is successfully updated", async () => {
			mockDeps.memberRepository = {
				findMembership: mock(() =>
					Promise.resolve(
						WorkspaceMember.reconstitute({
							workspaceId: validWorkspaceId,
							userId: validMemberId,
							role: WORKSPACE_ROLES.VIEWER,
							joinedAt: new Date(),
							updatedAt: new Date(),
						}),
					),
				),
				update: mock(() => Promise.resolve()),
			} as any;

			const app = createTestApp();
			const response = await app.handle(patchRole({ role: "admin" }));

			expect(response.status).toBe(200);

			expect(mockDeps.memberRepository.update).toHaveBeenCalled();
			expect(mockDeps.realtimePublisher.publish).toHaveBeenCalledWith({
				topic: `workspace:${validWorkspaceId}`,
				event: "MEMBER_ROLE_CHANGED",
				data: {
					userId: validMemberId,
					role: "admin",
					actorUserId: mockUserId,
				},
			});
			expect(mockDeps.realtimeConnections.closeUser).not.toHaveBeenCalled();
		});

		test("should return 400 when trying to change the role of the owner", async () => {
			mockDeps.memberRepository = {
				findMembership: mock(() =>
					Promise.resolve(
						WorkspaceMember.reconstitute({
							workspaceId: validWorkspaceId,
							userId: validMemberId,
							role: WORKSPACE_ROLES.OWNER,
							joinedAt: new Date(),
							updatedAt: new Date(),
						}),
					),
				),
				update: mock(() => Promise.resolve()),
			} as any;

			const app = createTestApp();
			const response = await app.handle(patchRole({ role: "admin" }));

			expect(response.status).toBe(
				workspaceMemberErrors.CANNOT_CHANGE_OWNER_ROLE.statusCode,
			);
			expect(mockDeps.memberRepository.update).not.toHaveBeenCalled();
			expect(mockDeps.realtimePublisher.publish).not.toHaveBeenCalled();
		});

		test("should return 404 when the target member does not belong to the workspace", async () => {
			mockDeps.memberRepository = {
				findMembership: mock(() => Promise.resolve(null)),
				update: mock(() => Promise.resolve()),
			} as any;

			const app = createTestApp();
			const response = await app.handle(patchRole({ role: "admin" }));

			expect(response.status).toBe(
				workspaceMemberErrors.NOT_A_MEMBER.statusCode,
			);
			expect(mockDeps.memberRepository.update).not.toHaveBeenCalled();
		});
	});

	// =========================================================================
	// 9. DELETE /v1/workspaces/:workspaceId/members/:memberId
	// =========================================================================
	describe("DELETE /v1/workspaces/:workspaceId/members/:memberId", () => {
		const validWorkspaceId = "01H8X5Y9Z0123456789ABCDEF2";
		const validMemberId = "01H8X5Y9Z0123456789ABCDEF3";

		const deleteMember = (memberId = validMemberId) =>
			new Request(
				`http://localhost/v1/workspaces/${validWorkspaceId}/members/${memberId}`,
				{ method: "DELETE" },
			);

		const reconstituteMember = (userId: string, role: string) =>
			WorkspaceMember.reconstitute({
				workspaceId: validWorkspaceId,
				userId,
				role: role as never,
				joinedAt: new Date(),
				updatedAt: new Date(),
			});

		test("should return 403 when the user lacks the required roles", async () => {
			mockDeps.workspaceAuthorization.excecute = mock(() =>
				Promise.resolve(
					Result.failure<WorkspaceMember>(
						workspaceMemberErrors.INSUFFICIENT_PERMISSIONS,
					),
				),
			);

			const app = createTestApp();
			const response = await app.handle(deleteMember());

			expect(mockDeps.workspaceAuthorization.excecute).toHaveBeenCalledWith({
				workspaceId: validWorkspaceId,
				userId: mockUserId,
				requiredRoles: [WORKSPACE_ROLES.OWNER, WORKSPACE_ROLES.ADMIN],
			});

			expect(response.status).toBe(403);
		});

		test("should return 404 when the user is not a member of the workspace", async () => {
			mockDeps.workspaceAuthorization.excecute = mock(() =>
				Promise.resolve(
					Result.failure<WorkspaceMember>(workspaceMemberErrors.NOT_A_MEMBER),
				),
			);

			const app = createTestApp();
			const response = await app.handle(deleteMember());

			expect(response.status).toBe(
				workspaceMemberErrors.NOT_A_MEMBER.statusCode,
			);
		});

		test("should return 422 when the member id is invalid", async () => {
			const app = createTestApp();
			const response = await app.handle(deleteMember("invalid-id"));

			expect(response.status).toBe(422);
		});

		test("should return 200 and the removed member id when successfully removed", async () => {
			mockDeps.memberRepository = {
				findMembership: mock(async ({ userId }) =>
					userId === validMemberId
						? reconstituteMember(validMemberId, WORKSPACE_ROLES.VIEWER)
						: reconstituteMember(mockUserId, WORKSPACE_ROLES.ADMIN),
				),
				remove: mock(() => Promise.resolve()),
			} as any;

			const app = createTestApp();
			const response = await app.handle(deleteMember());

			expect(response.status).toBe(200);

			const body = await response.json();
			expect(body.memberId).toBe(validMemberId);
			expect(mockDeps.memberRepository.remove).toHaveBeenCalled();
			expect(mockDeps.realtimePublisher.publish).toHaveBeenCalledWith({
				topic: `workspace:${validWorkspaceId}`,
				event: "MEMBER_REMOVED",
				data: {
					userId: validMemberId,
					actorUserId: mockUserId,
				},
			});
			expect(mockDeps.realtimeConnections.closeUser).toHaveBeenCalledWith(
				validWorkspaceId,
				validMemberId,
			);
		});

		test("should return 400 when trying to remove the workspace owner", async () => {
			mockDeps.memberRepository = {
				findMembership: mock(async ({ userId }) =>
					userId === validMemberId
						? reconstituteMember(validMemberId, WORKSPACE_ROLES.OWNER)
						: reconstituteMember(mockUserId, WORKSPACE_ROLES.ADMIN),
				),
				remove: mock(() => Promise.resolve()),
			} as any;

			const app = createTestApp();
			const response = await app.handle(deleteMember());

			expect(response.status).toBe(
				workspaceMemberErrors.CANNOT_REMOVE_OWNER.statusCode,
			);
			expect(mockDeps.memberRepository.remove).not.toHaveBeenCalled();
			expect(mockDeps.realtimePublisher.publish).not.toHaveBeenCalled();
			expect(mockDeps.realtimeConnections.closeUser).not.toHaveBeenCalled();
		});

		test("should return 400 when the user tries to remove themselves", async () => {
			mockDeps.memberRepository = {
				findMembership: mock(() =>
					Promise.resolve(
						reconstituteMember(mockUserId, WORKSPACE_ROLES.ADMIN),
					),
				),
				remove: mock(() => Promise.resolve()),
			} as any;

			const app = createTestApp();
			const response = await app.handle(deleteMember(mockUserId));

			expect(response.status).toBe(
				workspaceMemberErrors.CANNOT_REMOVE_SELF.statusCode,
			);
			expect(mockDeps.memberRepository.remove).not.toHaveBeenCalled();
		});

		test("should return 403 when an admin tries to remove another admin", async () => {
			mockDeps.memberRepository = {
				findMembership: mock(async ({ userId }) =>
					userId === validMemberId
						? reconstituteMember(validMemberId, WORKSPACE_ROLES.ADMIN)
						: reconstituteMember(mockUserId, WORKSPACE_ROLES.ADMIN),
				),
				remove: mock(() => Promise.resolve()),
			} as any;

			const app = createTestApp();
			const response = await app.handle(deleteMember());

			expect(response.status).toBe(
				workspaceMemberErrors.ONLY_OWNER_CAN_REMOVE_ADMIN.statusCode,
			);
			expect(mockDeps.memberRepository.remove).not.toHaveBeenCalled();
		});

		test("should return 404 when the target member does not belong to the workspace", async () => {
			mockDeps.memberRepository = {
				findMembership: mock(({ userId }) =>
					userId === validMemberId
						? Promise.resolve(null)
						: Promise.resolve(
								reconstituteMember(mockUserId, WORKSPACE_ROLES.ADMIN),
							),
				),
				remove: mock(() => Promise.resolve()),
			} as any;

			const app = createTestApp();
			const response = await app.handle(deleteMember());

			expect(response.status).toBe(
				workspaceMemberErrors.NOT_A_MEMBER.statusCode,
			);
			expect(mockDeps.memberRepository.remove).not.toHaveBeenCalled();
		});
	});

	// =========================================================================
	// 9. GET /v1/workspaces/:workspaceId/settings
	// =========================================================================
	describe("GET /v1/workspaces/:workspaceId/settings", () => {
		const validWorkspaceId = "01H8X5Y9Z0123456789ABCDEF2";

		const reconstituteWorkspace = () =>
			Workspace.reconstitute({
				id: validWorkspaceId,
				name: "Taller Central",
				createdAt: new Date("2024-01-01T00:00:00.000Z"),
				updatedAt: new Date("2024-01-02T00:00:00.000Z"),
				orderCount: 3,
				prefix: "ABCD",
				ownerId: mockUserId,
				workspaceCompany: {
					name: "Taller Central SA",
					phone: "5512345678",
					email: "contacto@taller.mx",
					address: "Calle 123",
					logoKey: "logos/taller.png",
				},
			});

		test("should return 403 when the user lacks the required roles", async () => {
			mockDeps.workspaceAuthorization.excecute = mock(() =>
				Promise.resolve(
					Result.failure<WorkspaceMember>(
						workspaceMemberErrors.INSUFFICIENT_PERMISSIONS,
					),
				),
			);

			const app = createTestApp();
			const response = await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/settings`,
					{ method: "GET" },
				),
			);

			expect(mockDeps.workspaceAuthorization.excecute).toHaveBeenCalledWith({
				workspaceId: validWorkspaceId,
				userId: mockUserId,
				requiredRoles: [WORKSPACE_ROLES.OWNER, WORKSPACE_ROLES.ADMIN],
			});
			expect(response.status).toBe(403);
		});

		test("should return 422 when the workspace id is invalid", async () => {
			const app = createTestApp();
			const response = await app.handle(
				new Request("http://localhost/v1/workspaces/invalid-id/settings", {
					method: "GET",
				}),
			);

			expect(response.status).toBe(422);
		});

		test("should return WORKSPACE_NOT_FOUND when the workspace does not exist", async () => {
			mockDeps.workspaceRepository = {
				getById: mock(() => Promise.resolve(null)),
			} as any;

			const app = createTestApp();
			const response = await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/settings`,
					{ method: "GET" },
				),
			);

			expect(response.status).toBe(
				workspaceErrors.WORKSPACE_NOT_FOUND.statusCode,
			);
			expect((await response.json()).code).toBe(
				workspaceErrors.WORKSPACE_NOT_FOUND.code,
			);
		});

		test("should return 200 with the workspace settings when authorized", async () => {
			const workspace = reconstituteWorkspace();
			mockDeps.workspaceRepository = {
				getById: mock(() => Promise.resolve(workspace)),
			} as any;
			mockDeps.publicAssetStorage = {
				getPublicUrl: mock((key: string) => `https://cdn.test/${key}`),
			} as any;

			const app = createTestApp();
			const response = await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/settings`,
					{ method: "GET" },
				),
			);

			expect(response.status).toBe(200);
			expect(await response.json()).toEqual({
				id: validWorkspaceId,
				name: "Taller Central",
				logoUrl: "https://cdn.test/logos/taller.png",
				company: {
					name: "Taller Central SA",
					phone: "5512345678",
					email: "contacto@taller.mx",
					address: "Calle 123",
				},
			});
		});
	});

	// =========================================================================
	// 10. PATCH /v1/workspaces/:workspaceId
	// =========================================================================
	describe("PATCH /v1/workspaces/:workspaceId", () => {
		const validWorkspaceId = "01H8X5Y9Z0123456789ABCDEF2";
		const validPayload = {
			workspaceName: "Taller Actualizado",
			companyDetails: {
				name: "Taller Actualizado SA",
				phone: "5512345678",
				email: "nuevo@taller.mx",
				address: "Nueva Dirección 456",
			},
		};

		const buildRequest = (payload: unknown = validPayload) =>
			new Request(`http://localhost/v1/workspaces/${validWorkspaceId}`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(payload),
			});

		const reconstituteWorkspace = () =>
			Workspace.reconstitute({
				id: validWorkspaceId,
				name: "Taller Central",
				createdAt: new Date("2024-01-01T00:00:00.000Z"),
				updatedAt: new Date("2024-01-02T00:00:00.000Z"),
				orderCount: 0,
				prefix: "ABCD",
				ownerId: mockUserId,
				workspaceCompany: {
					name: "Taller Central SA",
					phone: "5512345678",
					email: "contacto@taller.mx",
					address: "Calle 123",
					logoKey: "logos/taller.png",
				},
			});

		test("should return 403 when the user lacks the required roles", async () => {
			mockDeps.workspaceAuthorization.excecute = mock(() =>
				Promise.resolve(
					Result.failure<WorkspaceMember>(
						workspaceMemberErrors.INSUFFICIENT_PERMISSIONS,
					),
				),
			);

			const app = createTestApp();
			const response = await app.handle(buildRequest());

			expect(mockDeps.workspaceAuthorization.excecute).toHaveBeenCalledWith({
				workspaceId: validWorkspaceId,
				userId: mockUserId,
				requiredRoles: [WORKSPACE_ROLES.OWNER, WORKSPACE_ROLES.ADMIN],
			});
			expect(response.status).toBe(403);
		});

		test("should return 422 when the body is invalid", async () => {
			const app = createTestApp();
			const response = await app.handle(
				buildRequest({
					workspaceName: "",
					companyDetails: {
						name: "",
						phone: "123",
						email: "correo-invalido",
						address: "",
					},
				}),
			);

			expect(response.status).toBe(422);
		});

		test("should return WORKSPACE_NOT_FOUND when the workspace does not exist", async () => {
			mockDeps.workspaceRepository = {
				getById: mock(() => Promise.resolve(null)),
				update: mock(() => Promise.resolve()),
			} as any;

			const app = createTestApp();
			const response = await app.handle(buildRequest());

			expect(response.status).toBe(
				workspaceErrors.WORKSPACE_NOT_FOUND.statusCode,
			);
			expect((await response.json()).code).toBe(
				workspaceErrors.WORKSPACE_NOT_FOUND.code,
			);
			expect(mockDeps.workspaceRepository.update).not.toHaveBeenCalled();
		});

		test("should update the workspace and return 200 when authorized", async () => {
			const workspace = reconstituteWorkspace();
			const update = mock(() => Promise.resolve());
			mockDeps.workspaceRepository = {
				getById: mock(() => Promise.resolve(workspace)),
				update,
			} as any;

			const app = createTestApp();
			const response = await app.handle(buildRequest());

			expect(response.status).toBe(200);
			expect(update).toHaveBeenCalledTimes(1);
			expect(workspace.name).toBe("Taller Actualizado");
			expect(workspace.company.name).toBe("Taller Actualizado SA");
			expect(workspace.company.email).toBe("nuevo@taller.mx");
			expect(workspace.company.address).toBe("Nueva Dirección 456");
			expect(workspace.company.logoKey).toBe("logos/taller.png");
		});
	});
});
