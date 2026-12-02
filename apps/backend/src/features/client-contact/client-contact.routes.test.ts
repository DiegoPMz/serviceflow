  /** biome-ignore-all lint/suspicious/noExplicitAny: <Just for testing porpuses> */

import { beforeEach, describe, expect, mock, test } from "bun:test";
import { Result } from "@serviceflow/backend/shared/result";
import Elysia from "elysia";
import { ClientErrors } from "../client/common/client.errors";
import { workspaceMemberErrors } from "../workspace/common/workspace-member.errors";
import {
	WORKSPACE_ROLES,
	type WorkspaceMember,
} from "../workspace/common/workspace-member.model";
import { ClientContactErrors } from "./common/client-contact.errors";
import { type ClientContactDependencies, clientContactRoutes } from "./index";

const mockUserId = "01H8X5Y9Z0123456789ABCDEF1";
const validWorkspaceId = "01H8X5Y9Z0123456789ABCDEF2";
const validClientId = "01H8X5Y9Z0123456789ABCDEF3";
const validContactId = "01H8X5Y9Z0123456789ABCDEF4";

const mockAuthPlugin = new Elysia({ name: "mock-auth" }).derive(
	{ as: "global" },
	() => ({
		auth: {
			userId: mockUserId,
		},
	}),
);

const validCreateBody = {
	name: "María López",
	email: "maria@example.com",
	phoneNumber: "+5215551234567",
};

describe("ClientContact HTTP Routes - Unit Tests", () => {
	let mockDeps: ClientContactDependencies;

	beforeEach(() => {
		mock.restore();

		mockDeps = {
			clientRepository: {
				getByIds: mock(() => Promise.resolve(null)),
			} as any,
			clientContactRepository: {
				save: mock(() => Promise.resolve()),
				update: mock(() => Promise.resolve()),
				getByIds: mock(() => Promise.resolve(null)),
				getAllPaginated: mock(() =>
					Promise.resolve({ items: [], cursor: null, hasNextPage: false }),
				),
			} as any,
			workspaceAuthorization: {
				excecute: mock(() => Promise.resolve(Result.success(true))),
			} as any,
		};
	});

	const createTestApp = () =>
		new Elysia().use(clientContactRoutes(mockAuthPlugin as any, mockDeps));

	const contactsUrl = `http://localhost/v1/workspaces/${validWorkspaceId}/clients/${validClientId}/contacts`;
	const contactUrl = `${contactsUrl}/${validContactId}`;

	test("POST should return 422 when the body is invalid", async () => {
		const app = createTestApp();

		const response = await app.handle(
			new Request(contactsUrl, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ ...validCreateBody, name: "" }),
			}),
		);

		expect(response.status).toBe(422);
	});

	test("POST should return 422 when the clientId param is invalid", async () => {
		const app = createTestApp();

		const response = await app.handle(
			new Request(
				`http://localhost/v1/workspaces/${validWorkspaceId}/clients/not-a-valid-id/contacts`,
				{
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(validCreateBody),
				},
			),
		);

		expect(response.status).toBe(422);
	});

	test("POST should return 403 when the user lacks required roles", async () => {
		mockDeps.workspaceAuthorization.excecute = mock(() =>
			Promise.resolve(
				Result.failure<WorkspaceMember>(
					workspaceMemberErrors.INSUFFICIENT_PERMISSIONS,
				),
			),
		);

		const app = createTestApp();
		const response = await app.handle(
			new Request(contactsUrl, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(validCreateBody),
			}),
		);

		expect(response.status).toBe(403);
	});

	test("POST should return 404 when the client does not exist", async () => {
		const app = createTestApp();
		const response = await app.handle(
			new Request(contactsUrl, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(validCreateBody),
			}),
		);

		expect(response.status).toBe(404);

		const body = await response.json();
		expect(body.code).toBe(ClientErrors.CLIENT_NOT_FOUND.code);
	});

	test("POST should return 201 with the created contact id", async () => {
		mockDeps.clientRepository.getByIds = mock(() =>
			Promise.resolve({
				id: validClientId,
				name: "Juan Pérez",
				email: null,
				phoneNumber: null,
				location: "CDMX",
			} as any),
		);

		const app = createTestApp();
		const response = await app.handle(
			new Request(contactsUrl, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(validCreateBody),
			}),
		);

		expect(response.status).toBe(201);

		const body = await response.json();
		expect(body.clientContactId).toBeString();
	});

	test("GET list should return 200 with the paginated contacts", async () => {
		mockDeps.clientRepository.getByIds = mock(() =>
			Promise.resolve({ id: validClientId } as any),
		);

		const app = createTestApp();
		const response = await app.handle(
			new Request(`${contactsUrl}?limit=10&orderBy=name&direction=asc`, {
				method: "GET",
			}),
		);

		expect(response.status).toBe(200);

		const body = await response.json();
		expect(body.items).toEqual([]);
		expect(body.hasNextPage).toBe(false);
	});

	test("GET one should return 404 when the contact does not exist", async () => {
		const app = createTestApp();
		const response = await app.handle(
			new Request(contactUrl, { method: "GET" }),
		);

		expect(response.status).toBe(404);

		const body = await response.json();
		expect(body.code).toBe(ClientContactErrors.CLIENT_CONTACT_NOT_FOUND.code);
	});

	test("PATCH should return 200 when the contact is updated", async () => {
		mockDeps.clientContactRepository.getByIds = mock(() =>
			Promise.resolve({
				id: validContactId,
				clientId: validClientId,
				name: "María López",
				email: "maria@example.com",
				phoneNumber: "+5215551234567",
				deactivatedAt: null,
				createdAt: new Date(),
				updatedAt: new Date(),
				isActive: true,
				update: mock(() => ({ isFailure: false })),
			} as any),
		);

		const app = createTestApp();
		const response = await app.handle(
			new Request(contactUrl, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ name: "Nuevo Nombre" }),
			}),
		);

		expect(response.status).toBe(200);
	});

	test("DELETE should return 200 when the contact is deactivated", async () => {
		mockDeps.clientContactRepository.getByIds = mock(() =>
			Promise.resolve({
				id: validContactId,
				clientId: validClientId,
				name: "María López",
				email: null,
				phoneNumber: null,
				deactivatedAt: null,
				createdAt: new Date(),
				updatedAt: new Date(),
				isActive: true,
				deactivate: mock(() => ({ isFailure: false })),
			} as any),
		);

		const app = createTestApp();
		const response = await app.handle(
			new Request(contactUrl, { method: "DELETE" }),
		);

		expect(response.status).toBe(200);
	});

	test("GET list should return 403 when the user is not a member", async () => {
		mockDeps.workspaceAuthorization.excecute = mock(() =>
			Promise.resolve(
				Result.failure<WorkspaceMember>(workspaceMemberErrors.NOT_A_MEMBER),
			),
		);

		const app = createTestApp();
		const response = await app.handle(
			new Request(contactsUrl, { method: "GET" }),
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
		expect(response.status).toBe(workspaceMemberErrors.NOT_A_MEMBER.statusCode);
	});
});
