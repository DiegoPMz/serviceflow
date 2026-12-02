import { describe, expect, test } from "bun:test";
import { clientContacts } from "@serviceflow/backend/shared/database";
import { seedClient } from "@serviceflow/backend/shared/database/seeds/client.seeds";
import { seedWorkspace } from "@serviceflow/backend/shared/database/seeds/workspace.seeds";
import { runTestInTransaction } from "@serviceflow/backend/shared/tests";
import { eq } from "drizzle-orm";
import { ClientErrors } from "../client/common/client.errors";
import { clientDrizzleRepository } from "../client/common/client-drizzle-repository";
import { clientContactDrizzleRepository } from "./common/client-contact-drizzle-repository";
import { createClientContactHandler } from "./create-client-contact";

describe("Create-ClientContact Integration Tests", () => {
	test("Should create a contact for an existing client", async () => {
		await runTestInTransaction(async (tx) => {
			const workspaceId = await seedWorkspace(tx);
			const client = await seedClient(tx, { workspaceId });

			const result = await createClientContactHandler({
				command: {
					workspaceId,
					clientId: client.id,
					name: "María López",
					email: "maria@example.com",
					phoneNumber: "+5215551234567",
				},
				clientRepository: clientDrizzleRepository(tx),
				clientContactRepository: clientContactDrizzleRepository(tx),
			});

			expect(result.isSuccess).toBe(true);
			expect(result.value).toBeString();

			const [stored] = await tx
				.select()
				.from(clientContacts)
				.where(eq(clientContacts.id, result.value));

			expect(stored?.clientId).toBe(client.id);
			expect(stored?.name).toBe("María López");
			expect(stored?.email).toBe("maria@example.com");
			expect(stored?.phoneNumber).toBe("+5215551234567");
			expect(stored?.deactivatedAt).toBeNull();
		});
	});

	test("Should create a contact without email or phone", async () => {
		await runTestInTransaction(async (tx) => {
			const workspaceId = await seedWorkspace(tx);
			const client = await seedClient(tx, { workspaceId });

			const result = await createClientContactHandler({
				command: {
					workspaceId,
					clientId: client.id,
					name: "María López",
					email: null,
					phoneNumber: null,
				},
				clientRepository: clientDrizzleRepository(tx),
				clientContactRepository: clientContactDrizzleRepository(tx),
			});

			expect(result.isSuccess).toBe(true);

			const [stored] = await tx
				.select()
				.from(clientContacts)
				.where(eq(clientContacts.id, result.value));

			expect(stored?.email).toBeNull();
			expect(stored?.phoneNumber).toBeNull();
		});
	});

	test("Should return CLIENT_NOT_FOUND when the client does not exist", async () => {
		await runTestInTransaction(async (tx) => {
			const workspaceId = await seedWorkspace(tx);

			const result = await createClientContactHandler({
				command: {
					workspaceId,
					clientId: "01H8X5Y9Z0123456789ABCDEF9",
					name: "María López",
					email: null,
					phoneNumber: null,
				},
				clientRepository: clientDrizzleRepository(tx),
				clientContactRepository: clientContactDrizzleRepository(tx),
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(ClientErrors.CLIENT_NOT_FOUND.code);
		});
	});

	test("Should return CLIENT_NOT_FOUND when the client belongs to another workspace", async () => {
		await runTestInTransaction(async (tx) => {
			const workspaceId = await seedWorkspace(tx);
			const otherWorkspaceId = await seedWorkspace(tx);
			const client = await seedClient(tx, { workspaceId: otherWorkspaceId });

			const result = await createClientContactHandler({
				command: {
					workspaceId,
					clientId: client.id,
					name: "María López",
					email: null,
					phoneNumber: null,
				},
				clientRepository: clientDrizzleRepository(tx),
				clientContactRepository: clientContactDrizzleRepository(tx),
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(ClientErrors.CLIENT_NOT_FOUND.code);
		});
	});
});
