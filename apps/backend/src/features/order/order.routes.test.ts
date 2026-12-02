/** biome-ignore-all lint/suspicious/noExplicitAny: <Just for testing porpuses> */

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { Result } from "@serviceflow/backend/shared/result";
import { ORDER_ERROR_CODES } from "@serviceflow/error-codes";
import Elysia from "elysia";
import { ClientErrors } from "../client/common/client.errors";
import { workspaceMemberErrors } from "../workspace/common/workspace-member.errors";
import {
	WORKSPACE_ROLES,
	type WorkspaceMember,
} from "../workspace/common/workspace-member.model";
import { OrderErrors } from "./common/order.errors";
import { Order } from "./common/order.model";
import type { OrderSummaryReadModel } from "./common/order-summary.read-model";
import { type OrderDependencies, orderRoutes } from "./index";

const mockUserId = "01H8X5Y9Z0123456789ABCDEF1";

const mockAuthPlugin = new Elysia({ name: "mock-auth" }).derive(
	{ as: "global" },
	() => ({
		auth: {
			userId: mockUserId,
		},
	}),
);

const validWorkspaceId = "01H8X5Y9Z0123456789ABCDEF2";
const validOrderId = "01H8X5Y9Z0123456789ABCDEF6";

const ONE_PIXEL_PNG =
	"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

const validCreateBody = {
	clientId: "01H8X5Y9Z0123456789ABCDEF3",
	deviceId: "01H8X5Y9Z0123456789ABCDEF4",
	observations: "Pantalla rota",
	serviceType: "preventive_maintenance",
	components: [{ id: "01H8X5Y9Z0123456789ABCDEF5", quantity: 1 }],
};

const validGenerateDocumentBody = {
	deviceImageBase64: ONE_PIXEL_PNG,
	clientSignatureBase64: ONE_PIXEL_PNG,
};

const buildOrder = (
	overrides: Partial<Parameters<typeof Order.reconstitute>[0]> = {},
) =>
	Order.reconstitute({
		id: validOrderId,
		clientId: validCreateBody.clientId,
		clientContactId: null,
		deviceId: validCreateBody.deviceId,
		userId: mockUserId,
		workspaceId: validWorkspaceId,
		observations: "Pantalla rota",
		serviceType: "preventive_maintenance",
		folio: "TEST1",
		clientNameSnapshot: "Juan Pérez",
		clientEmailSnapshot: "juan@example.com",
		clientPhoneSnapshot: "+5215551234567",
		clientLocationSnapshot: "CDMX",
		clientContactNameSnapshot: null,
		clientContactEmailSnapshot: null,
		clientContactPhoneSnapshot: null,
		deviceBrandSnapshot: "Samsung",
		deviceModelSnapshot: "Galaxy S21",
		deviceSerialNumberSnapshot: "SN-ABC123",
		orderComponents: [],
		createdAt: new Date(),
		updatedAt: new Date(),
		documentKey: null,
		userNameSnapshot: "Juan Pérez",
		status: "pendiente",
		...overrides,
	});

const buildWorkspace = () => ({
	id: validWorkspaceId,
	prefix: "TEST",
	orderCount: 0,
	company: { logoKey: null } as any,
	increaseCount: mock(() => undefined),
});

describe("Order HTTP Routes - Unit Tests", () => {
	let mockDeps: OrderDependencies;
	let mockWorkspace: ReturnType<typeof buildWorkspace>;

	beforeEach(() => {
		mock.restore();
		mockWorkspace = buildWorkspace();

		mockDeps = {
			orderRepository: {
				save: mock(() => Promise.resolve()),
				getById: mock(() => Promise.resolve(null)),
				update: mock(() => Promise.resolve()),
				updateStatus: mock(() => Promise.resolve()),
				getAllPaginated: mock(() =>
					Promise.resolve({ items: [], cursor: null, hasNextPage: false }),
				),
			} as any,
			clientRepository: {
				getByIds: mock(() => Promise.resolve(null)),
			} as any,
			clientContactRepository: {
				getByIds: mock(() => Promise.resolve(null)),
			} as any,
			deviceRepository: {
				getByIds: mock(() => Promise.resolve(null)),
			} as any,
			workspaceRepository: {
				getById: mock(() => Promise.resolve(mockWorkspace)),
				update: mock(() => Promise.resolve()),
			} as any,
			userRepository: {
				getById: mock(() =>
					Promise.resolve({
						id: mockUserId,
						name: "Juan",
						lastName: "Pérez",
					}),
				),
				getPictureUrlById: mock(() => Promise.resolve(null)),
			} as any,
			unitOfWork: {
				transaction: mock((fn: (repos: any) => Promise<unknown>) =>
					fn({
						orders: mockDeps.orderRepository,
						workspaces: mockDeps.workspaceRepository,
						activities: { save: mock(() => Promise.resolve()) },
					}),
				),
			} as any,
			pdfGenerator: {
				generate: mock(() => Promise.resolve(new Uint8Array([1, 2, 3]))),
			} as any,
			publicAssetStorage: {
				getFileBase64: mock(() => Promise.resolve("")),
			} as any,
			privateDocumentStorage: {
				upload: mock(() => Promise.resolve(Result.success("key"))),
				createSignedDownloadUrl: mock(() =>
					Promise.resolve("https://cdn.example.com/doc.pdf"),
				),
			} as any,
			workspaceAuthorization: {
				excecute: mock(() => Promise.resolve(Result.success(true))),
			} as any,
		};
	});

	const createTestApp = () =>
		new Elysia().use(orderRoutes(mockAuthPlugin as any, mockDeps, {} as any));

	// =========================================================================
	// 1. POST /v1/workspaces/:workspaceId/orders
	// =========================================================================
	describe("POST /v1/workspaces/:workspaceId/orders", () => {
		test("should return 422 when the request body is invalid (e.g., empty observations)", async () => {
			const app = createTestApp();

			const response = await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/orders`,
					{
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							...validCreateBody,
							observations: "",
						}),
					},
				),
			);

			expect(response.status).toBe(422);
		});

		test("should return 422 when the serviceType is missing", async () => {
			const app = createTestApp();

			const { serviceType: _serviceType, ...bodyWithoutServiceType } =
				validCreateBody;

			const response = await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/orders`,
					{
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify(bodyWithoutServiceType),
					},
				),
			);

			expect(response.status).toBe(422);
		});

		test("should return 422 when the serviceType is not an allowed value", async () => {
			const app = createTestApp();

			const response = await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/orders`,
					{
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							...validCreateBody,
							serviceType: "repair",
						}),
					},
				),
			);

			expect(response.status).toBe(422);
		});

		test("should return 422 when a component quantity is invalid (e.g., quantity 0)", async () => {
			const app = createTestApp();

			const response = await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/orders`,
					{
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							...validCreateBody,
							components: [{ id: "01H8X5Y9Z0123456789ABCDEF5", quantity: 0 }],
						}),
					},
				),
			);

			expect(response.status).toBe(422);
		});

		test("should return 422 when the workspaceId param is invalid", async () => {
			const app = createTestApp();

			const response = await app.handle(
				new Request("http://localhost/v1/workspaces/not-a-valid-id/orders", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(validCreateBody),
				}),
			);

			expect(response.status).toBe(422);
		});

		test("should return 403 if user lacks required roles (e.g., viewer trying to create an order)", async () => {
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
					`http://localhost/v1/workspaces/${validWorkspaceId}/orders`,
					{
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify(validCreateBody),
					},
				),
			);

			expect(mockDeps.workspaceAuthorization.excecute).toHaveBeenCalledWith({
				workspaceId: validWorkspaceId,
				userId: mockUserId,
				requiredRoles: [
					WORKSPACE_ROLES.OWNER,
					WORKSPACE_ROLES.ADMIN,
					WORKSPACE_ROLES.TECHNICIAN,
				],
			});

			expect(response.status).toBe(403);
		});

		test("should return 404 when the client does not exist", async () => {
			const app = createTestApp();
			const response = await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/orders`,
					{
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify(validCreateBody),
					},
				),
			);

			expect(response.status).toBe(404);

			const body = await response.json();
			expect(body.code).toBe(ClientErrors.CLIENT_NOT_FOUND.code);
			expect(body.statusCode).toBe(404);
		});

		test("should return 201 Created when the order is successfully created", async () => {
			mockDeps.clientRepository.getByIds = mock(() =>
				Promise.resolve({
					id: validCreateBody.clientId,
					name: "Juan Pérez",
					email: "juan@example.com",
					phoneNumber: "+5215551234567",
					location: "CDMX",
				} as any),
			);
			mockDeps.deviceRepository.getByIds = mock(() =>
				Promise.resolve({
					id: validCreateBody.deviceId,
					brand: "Samsung",
					model: "Galaxy S21",
					serialNumber: "SN-ABC123",
					components: [
						{
							id: "01H8X5Y9Z0123456789ABCDEF5",
							name: "Batería",
							partNumber: "BAT-001",
							type: "supply",
						},
					],
				} as any),
			);

			const app = createTestApp();
			const response = await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/orders`,
					{
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify(validCreateBody),
					},
				),
			);

			expect(response.status).toBe(201);

			const body = await response.json();
			expect(body).toHaveProperty("orderId");
			expect(body.orderId).toBeString();
			expect(mockWorkspace.increaseCount).toHaveBeenCalled();
		});
	});

	// =========================================================================
	// 2. PATCH /v1/workspaces/:workspaceId/orders/:orderId/status
	// =========================================================================
	describe("PATCH /v1/workspaces/:workspaceId/orders/:orderId/status", () => {
		const statusUrl = `http://localhost/v1/workspaces/${validWorkspaceId}/orders/${validOrderId}/status`;

		test("should return 422 when the status is invalid", async () => {
			const app = createTestApp();

			const response = await app.handle(
				new Request(statusUrl, {
					method: "PATCH",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ status: "pendiente" }),
				}),
			);

			expect(response.status).toBe(422);
		});

		test("should return 422 when the status is missing", async () => {
			const app = createTestApp();

			const response = await app.handle(
				new Request(statusUrl, {
					method: "PATCH",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({}),
				}),
			);

			expect(response.status).toBe(422);
		});

		test("should return 422 when the orderId param is invalid", async () => {
			const app = createTestApp();

			const response = await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/orders/not-a-valid-id/status`,
					{
						method: "PATCH",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({ status: "entregada" }),
					},
				),
			);

			expect(response.status).toBe(422);
		});

		test("should return 403 if user lacks required roles", async () => {
			mockDeps.workspaceAuthorization.excecute = mock(() =>
				Promise.resolve(
					Result.failure<WorkspaceMember>(
						workspaceMemberErrors.INSUFFICIENT_PERMISSIONS,
					),
				),
			);

			const app = createTestApp();
			const response = await app.handle(
				new Request(statusUrl, {
					method: "PATCH",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ status: "entregada" }),
				}),
			);

			expect(mockDeps.workspaceAuthorization.excecute).toHaveBeenCalledWith({
				workspaceId: validWorkspaceId,
				userId: mockUserId,
				requiredRoles: [
					WORKSPACE_ROLES.OWNER,
					WORKSPACE_ROLES.ADMIN,
					WORKSPACE_ROLES.TECHNICIAN,
				],
			});

			expect(response.status).toBe(403);
		});

		test("should return 404 when the order does not exist", async () => {
			const app = createTestApp();
			const response = await app.handle(
				new Request(statusUrl, {
					method: "PATCH",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ status: "entregada" }),
				}),
			);

			expect(response.status).toBe(404);

			const body = await response.json();
			expect(body.code).toBe(OrderErrors.ORDER_NOT_FOUND.code);
			expect(body.statusCode).toBe(404);
			expect(mockDeps.orderRepository.updateStatus).not.toHaveBeenCalled();
		});

		test("should return 422 when the transition is not allowed", async () => {
			mockDeps.orderRepository.getById = mock(() =>
				Promise.resolve(buildOrder({ status: "cancelada" })),
			);

			const app = createTestApp();
			const response = await app.handle(
				new Request(statusUrl, {
					method: "PATCH",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ status: "entregada" }),
				}),
			);

			expect(response.status).toBe(422);

			const body = await response.json();
			expect(body.code).toBe(ORDER_ERROR_CODES.CANNOT_DELIVER_CANCELED);
			expect(mockDeps.orderRepository.updateStatus).not.toHaveBeenCalled();
		});

		test("should return 200 and persist the new status", async () => {
			mockDeps.orderRepository.getById = mock(() =>
				Promise.resolve(buildOrder()),
			);

			const app = createTestApp();
			const response = await app.handle(
				new Request(statusUrl, {
					method: "PATCH",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ status: "entregada" }),
				}),
			);

			expect(response.status).toBe(200);

			expect(mockDeps.orderRepository.updateStatus).toHaveBeenCalled();

			const persistedOrder = (
				mockDeps.orderRepository.updateStatus as ReturnType<typeof mock>
			).mock.calls[0]?.[0];
			expect(persistedOrder.status).toBe("entregada");
		});
	});

	// =========================================================================
	// 3. POST /v1/workspaces/:workspaceId/orders/:orderId/document
	// =========================================================================
	describe("POST /v1/workspaces/:workspaceId/orders/:orderId/document", () => {
		const documentUrl = `http://localhost/v1/workspaces/${validWorkspaceId}/orders/${validOrderId}/document`;

		test("should return 422 when deviceImageBase64 is not a valid data URI", async () => {
			const app = createTestApp();

			const response = await app.handle(
				new Request(documentUrl, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						...validGenerateDocumentBody,
						deviceImageBase64: "not-a-data-uri",
					}),
				}),
			);

			expect(response.status).toBe(422);
		});

		test("should return 422 when the orderId param is invalid", async () => {
			const app = createTestApp();

			const response = await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/orders/not-a-valid-id/document`,
					{
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify(validGenerateDocumentBody),
					},
				),
			);

			expect(response.status).toBe(422);
		});

		test("should return 403 if user lacks required roles", async () => {
			mockDeps.workspaceAuthorization.excecute = mock(() =>
				Promise.resolve(
					Result.failure<WorkspaceMember>(
						workspaceMemberErrors.INSUFFICIENT_PERMISSIONS,
					),
				),
			);

			const app = createTestApp();
			const response = await app.handle(
				new Request(documentUrl, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(validGenerateDocumentBody),
				}),
			);

			expect(response.status).toBe(403);
		});

		test("should return 201 when the document is successfully generated", async () => {
			mockDeps.orderRepository.getById = mock(() =>
				Promise.resolve(buildOrder()),
			);

			const app = createTestApp();
			const response = await app.handle(
				new Request(documentUrl, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(validGenerateDocumentBody),
				}),
			);

			expect(response.status).toBe(201);

			expect(mockDeps.orderRepository.update).toHaveBeenCalled();
		});
	});

	// =========================================================================
	// 4. GET /v1/workspaces/:workspaceId/orders/:orderId/document
	// =========================================================================
	describe("GET /v1/workspaces/:workspaceId/orders/:orderId/document", () => {
		const documentUrl = `http://localhost/v1/workspaces/${validWorkspaceId}/orders/${validOrderId}/document`;

		test("should return 422 when the orderId param is invalid", async () => {
			const app = createTestApp();

			const response = await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/orders/not-a-valid-id/document`,
					{
						method: "GET",
					},
				),
			);

			expect(response.status).toBe(422);
		});

		test("should return 403 if the user is not a member of the workspace", async () => {
			mockDeps.workspaceAuthorization.excecute = mock(() =>
				Promise.resolve(
					Result.failure<WorkspaceMember>(workspaceMemberErrors.NOT_A_MEMBER),
				),
			);

			const app = createTestApp();
			const response = await app.handle(
				new Request(documentUrl, {
					method: "GET",
				}),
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

		test("should return 404 when the document has not been generated", async () => {
			mockDeps.orderRepository.getById = mock(() =>
				Promise.resolve(buildOrder()),
			);

			const app = createTestApp();
			const response = await app.handle(
				new Request(documentUrl, {
					method: "GET",
				}),
			);

			expect(response.status).toBe(404);

			const body = await response.json();
			expect(body.code).toBe(OrderErrors.ORDER_DOCUMENT_NOT_GENERATED.code);
			expect(body.statusCode).toBe(404);
		});

		test("should return 200 with the signed download url", async () => {
			mockDeps.orderRepository.getById = mock(() =>
				Promise.resolve(buildOrder({ documentKey: "orders/TEST1.pdf" })),
			);

			const app = createTestApp();
			const response = await app.handle(
				new Request(documentUrl, {
					method: "GET",
				}),
			);

			expect(response.status).toBe(200);

			const body = await response.json();
			expect(body).toEqual({
				signedDownloadUrl: "https://cdn.example.com/doc.pdf",
			});
		});
	});

	// =========================================================================
	// 5. GET /v1/workspaces/:workspaceId/orders
	// =========================================================================
	describe("GET /v1/workspaces/:workspaceId/orders", () => {
		const listUrl = `http://localhost/v1/workspaces/${validWorkspaceId}/orders`;

		test("should return 422 when the workspaceId param is invalid", async () => {
			const app = createTestApp();

			const response = await app.handle(
				new Request("http://localhost/v1/workspaces/not-a-valid-id/orders", {
					method: "GET",
				}),
			);

			expect(response.status).toBe(422);
		});

		test("should return 422 when orderBy is invalid", async () => {
			const app = createTestApp();

			const response = await app.handle(
				new Request(`${listUrl}?orderBy=notAField`, {
					method: "GET",
				}),
			);

			expect(response.status).toBe(422);
		});

		test("should return 422 when status filter is invalid", async () => {
			const app = createTestApp();

			const response = await app.handle(
				new Request(`${listUrl}?status=notAStatus`, {
					method: "GET",
				}),
			);

			expect(response.status).toBe(422);
		});

		test("should return 403 if user lacks membership", async () => {
			mockDeps.workspaceAuthorization.excecute = mock(() =>
				Promise.resolve(
					Result.failure<WorkspaceMember>(workspaceMemberErrors.NOT_A_MEMBER),
				),
			);

			const app = createTestApp();
			const response = await app.handle(
				new Request(`${listUrl}?page=1&pageSize=20`, {
					method: "GET",
				}),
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

		test("should return 200 with paginated orders using default sorted by createdAt desc", async () => {
			const items: OrderSummaryReadModel[] = [
				{
					id: "01H8X5Y9Z0123456789ABCDEF6",
					folio: "TEST2",
					status: "pendiente",
					clientName: "Juan Pérez",
					deviceFullName: "Samsung Galaxy S21",
					createdByName: "Juan Pérez",
					userPictureUrl: null,
					createdAt: "2024-03-01T00:00:00.000Z",
					updatedAt: "2024-03-01T00:00:00.000Z",
				},
			];
			mockDeps.orderRepository.offsetPagination = mock(() =>
				Promise.resolve({
					items,
					page: 1,
					pageSize: 20,
					totalItems: 1,
					totalPages: 1,
				}),
			);

			const app = createTestApp();
			const response = await app.handle(
				new Request(`${listUrl}?page=1&pageSize=20`, {
					method: "GET",
				}),
			);

			expect(response.status).toBe(200);

			const body = await response.json();
			expect(body.items).toHaveLength(1);
			expect(body.page).toBe(1);
			expect(body.pageSize).toBe(20);
			expect(body.totalItems).toBe(1);
			expect(body.totalPages).toBe(1);

			expect(mockDeps.orderRepository.offsetPagination).toHaveBeenCalledWith({
				page: 1,
				pageSize: 20,
				direction: "asc",
				search: undefined,
				workspaceId: validWorkspaceId,
				status: undefined,
				deviceId: undefined,
			});
		});

		test("should forward pagination params and status filter", async () => {
			mockDeps.orderRepository.offsetPagination = mock(() =>
				Promise.resolve({
					items: [],
					page: 1,
					pageSize: 5,
					totalItems: 0,
					totalPages: 0,
				}),
			);

			const app = createTestApp();
			const response = await app.handle(
				new Request(
					`${listUrl}?page=1&pageSize=5&direction=asc&search=TECFIX&status=entregada`,
					{
						method: "GET",
					},
				),
			);

			expect(response.status).toBe(200);

			expect(mockDeps.orderRepository.offsetPagination).toHaveBeenCalledWith({
				page: 1,
				pageSize: 5,
				direction: "asc",
				search: "TECFIX",
				workspaceId: validWorkspaceId,
				status: "entregada",
				deviceId: undefined,
			});
		});

		test("should forward the deviceId filter", async () => {
			mockDeps.orderRepository.offsetPagination = mock(() =>
				Promise.resolve({
					items: [],
					page: 1,
					pageSize: 5,
					totalItems: 0,
					totalPages: 0,
				}),
			);

			const app = createTestApp();
			const response = await app.handle(
				new Request(
					`${listUrl}?page=1&pageSize=5&deviceId=${validCreateBody.deviceId}`,
					{
						method: "GET",
					},
				),
			);

			expect(response.status).toBe(200);

			expect(mockDeps.orderRepository.offsetPagination).toHaveBeenCalledWith({
				page: 1,
				pageSize: 5,
				direction: "asc",
				search: undefined,
				workspaceId: validWorkspaceId,
				status: undefined,
				deviceId: validCreateBody.deviceId,
			});
		});

		test("should return 422 when deviceId is invalid", async () => {
			const app = createTestApp();

			const response = await app.handle(
				new Request(`${listUrl}?page=1&pageSize=5&deviceId=invalid`, {
					method: "GET",
				}),
			);

			expect(response.status).toBe(422);
		});
	});

	// =========================================================================
	// 6. GET /v1/workspaces/:workspaceId/orders/:orderId
	// =========================================================================
	describe("GET /v1/workspaces/:workspaceId/orders/:orderId", () => {
		const detailsUrl = `http://localhost/v1/workspaces/${validWorkspaceId}/orders/${validOrderId}`;

		test("should return 422 when the orderId param is invalid", async () => {
			const app = createTestApp();

			const response = await app.handle(
				new Request(
					`http://localhost/v1/workspaces/${validWorkspaceId}/orders/not-a-valid-id`,
					{
						method: "GET",
					},
				),
			);

			expect(response.status).toBe(422);
		});

		test("should return 403 if the user is not a member of the workspace", async () => {
			mockDeps.workspaceAuthorization.excecute = mock(() =>
				Promise.resolve(
					Result.failure<WorkspaceMember>(workspaceMemberErrors.NOT_A_MEMBER),
				),
			);

			const app = createTestApp();
			const response = await app.handle(
				new Request(detailsUrl, {
					method: "GET",
				}),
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

		test("should return 404 when the order does not exist", async () => {
			const app = createTestApp();

			const response = await app.handle(
				new Request(detailsUrl, {
					method: "GET",
				}),
			);

			expect(response.status).toBe(404);

			const body = await response.json();
			expect(body.code).toBe(ORDER_ERROR_CODES.NOT_FOUND);
			expect(body.statusCode).toBe(404);
		});

		test("should return 200 with the order details", async () => {
			mockDeps.orderRepository.getById = mock(() =>
				Promise.resolve(buildOrder()),
			);
			mockDeps.userRepository.getPictureUrlById = mock(() =>
				Promise.resolve("https://example.com/avatar.png"),
			);

			const app = createTestApp();
			const response = await app.handle(
				new Request(detailsUrl, {
					method: "GET",
				}),
			);

			expect(response.status).toBe(200);

			const body = await response.json();
			expect(body.id).toBe(validOrderId);
			expect(body.technician.name).toBe("Juan Pérez");
			expect(body.technician.pictureUrl).toBe("https://example.com/avatar.png");
			expect(body.client.name).toBe("Juan Pérez");
			expect(body.device.fullName).toBe("Samsung Galaxy S21");

			expect(mockDeps.orderRepository.getById).toHaveBeenCalledWith(
				validOrderId,
			);
		});
	});
});
