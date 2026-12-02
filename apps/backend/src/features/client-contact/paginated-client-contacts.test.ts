import { describe, expect, test } from "bun:test";
import { seedClient } from "@serviceflow/backend/shared/database/seeds/client.seeds";
import { seedClientContact } from "@serviceflow/backend/shared/database/seeds/client-contact.seeds";
import { seedWorkspace } from "@serviceflow/backend/shared/database/seeds/workspace.seeds";
import { runTestInTransaction } from "@serviceflow/backend/shared/tests";
import { ClientErrors } from "../client/common/client.errors";
import { clientDrizzleRepository } from "../client/common/client-drizzle-repository";
import { clientContactDrizzleRepository } from "./common/client-contact-drizzle-repository";
import { paginatedClientContactsHandler } from "./paginated-client-contacts";

describe("Paginated-ClientContacts Integration Tests", () => {
	test("Should return PAGINATION_CURSOR_INVALID when the cursor is corrupted", async () => {
		await runTestInTransaction(async (tx) => {
			const workspaceId = await seedWorkspace(tx);
			const client = await seedClient(tx, { workspaceId });

			const result = await paginatedClientContactsHandler({
				query: {
					workspaceId,
					clientId: client.id,
					paginationRequest: {
						limit: 10,
						cursor: "not-a-valid-cursor!!!",
						orderBy: "name",
						direction: "asc",
					},
				},
				repository: clientContactDrizzleRepository(tx),
				clientRepository: clientDrizzleRepository(tx),
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe("PAGINATION_CURSOR_INVALID");
		});
	});

	test("Should return CLIENT_NOT_FOUND when the client does not belong to the workspace", async () => {
		await runTestInTransaction(async (tx) => {
			const workspaceId = await seedWorkspace(tx);
			const otherWorkspaceId = await seedWorkspace(tx);
			const client = await seedClient(tx, { workspaceId: otherWorkspaceId });

			const result = await paginatedClientContactsHandler({
				query: {
					workspaceId,
					clientId: client.id,
					paginationRequest: {
						limit: 10,
						orderBy: "name",
						direction: "asc",
					},
				},
				repository: clientContactDrizzleRepository(tx),
				clientRepository: clientDrizzleRepository(tx),
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(ClientErrors.CLIENT_NOT_FOUND.code);
		});
	});

	test("Should return only active contacts of the requested client", async () => {
		await runTestInTransaction(async (tx) => {
			const workspaceId = await seedWorkspace(tx);
			const otherWorkspaceId = await seedWorkspace(tx);
			const client = await seedClient(tx, { workspaceId });
			const otherClient = await seedClient(tx, { workspaceId });
			const otherWorkspaceClient = await seedClient(tx, {
				workspaceId: otherWorkspaceId,
			});

			await seedClientContact(tx, { clientId: client.id, name: "Ana" });
			await seedClientContact(tx, { clientId: client.id, name: "Beto" });
			await seedClientContact(tx, {
				clientId: client.id,
				name: "Inactivo",
				deactivatedAt: new Date(),
			});
			await seedClientContact(tx, {
				clientId: otherClient.id,
				name: "Otro Cliente",
			});
			await seedClientContact(tx, {
				clientId: otherWorkspaceClient.id,
				name: "Otro Workspace",
			});

			const result = await paginatedClientContactsHandler({
				query: {
					workspaceId,
					clientId: client.id,
					paginationRequest: {
						limit: 10,
						orderBy: "name",
						direction: "asc",
					},
				},
				repository: clientContactDrizzleRepository(tx),
				clientRepository: clientDrizzleRepository(tx),
			});

			expect(result.isSuccess).toBe(true);
			expect(result.value.items.map((item) => item.name)).toEqual([
				"Ana",
				"Beto",
			]);
			expect(result.value.hasNextPage).toBe(false);
		});
	});

	test("Should paginate by name using the cursor", async () => {
		await runTestInTransaction(async (tx) => {
			const workspaceId = await seedWorkspace(tx);
			const client = await seedClient(tx, { workspaceId });

			for (const name of ["Ana", "Beto", "Carla"]) {
				await seedClientContact(tx, { clientId: client.id, name });
			}

			const firstPage = await paginatedClientContactsHandler({
				query: {
					workspaceId,
					clientId: client.id,
					paginationRequest: {
						limit: 2,
						orderBy: "name",
						direction: "asc",
					},
				},
				repository: clientContactDrizzleRepository(tx),
				clientRepository: clientDrizzleRepository(tx),
			});

			expect(firstPage.isSuccess).toBe(true);
			expect(firstPage.value.items.map((item) => item.name)).toEqual([
				"Ana",
				"Beto",
			]);
			expect(firstPage.value.hasNextPage).toBe(true);
			expect(firstPage.value.cursor).toBeString();

			const secondPage = await paginatedClientContactsHandler({
				query: {
					workspaceId,
					clientId: client.id,
					paginationRequest: {
						limit: 2,
						cursor: firstPage.value.cursor as string,
						orderBy: "name",
						direction: "asc",
					},
				},
				repository: clientContactDrizzleRepository(tx),
				clientRepository: clientDrizzleRepository(tx),
			});

			expect(secondPage.isSuccess).toBe(true);
			expect(secondPage.value.items.map((item) => item.name)).toEqual([
				"Carla",
			]);
			expect(secondPage.value.hasNextPage).toBe(false);
		});
	});

	test("Should filter contacts by search", async () => {
		await runTestInTransaction(async (tx) => {
			const workspaceId = await seedWorkspace(tx);
			const client = await seedClient(tx, { workspaceId });

			await seedClientContact(tx, {
				clientId: client.id,
				name: "María López",
				email: "maria@example.com",
			});
			await seedClientContact(tx, {
				clientId: client.id,
				name: "Pedro Ruiz",
				email: "pedro@example.com",
			});

			const result = await paginatedClientContactsHandler({
				query: {
					workspaceId,
					clientId: client.id,
					paginationRequest: {
						limit: 10,
						orderBy: "name",
						direction: "asc",
						search: "maria",
					},
				},
				repository: clientContactDrizzleRepository(tx),
				clientRepository: clientDrizzleRepository(tx),
			});

			expect(result.isSuccess).toBe(true);
			expect(result.value.items.map((item) => item.name)).toEqual([
				"María López",
			]);
		});
	});
});
