import { describe, expect, test } from "bun:test";
import { seedClient } from "@serviceflow/backend/shared/database/seeds/client.seeds";
import { seedClientContact } from "@serviceflow/backend/shared/database/seeds/client-contact.seeds";
import { seedWorkspace } from "@serviceflow/backend/shared/database/seeds/workspace.seeds";
import { runTestInTransaction } from "@serviceflow/backend/shared/tests";
import { ClientContactErrors } from "./common/client-contact.errors";
import { clientContactDrizzleRepository } from "./common/client-contact-drizzle-repository";
import { getClientContactHandler } from "./get-client-contact";

describe("Get-ClientContact Integration Tests", () => {
	test("Should return a contact that belongs to the client", async () => {
		await runTestInTransaction(async (tx) => {
			const workspaceId = await seedWorkspace(tx);
			const client = await seedClient(tx, { workspaceId });
			const contact = await seedClientContact(tx, {
				clientId: client.id,
				name: "María López",
				email: "maria@example.com",
				phoneNumber: "+5215551234567",
			});

			const result = await getClientContactHandler({
				query: {
					workspaceId,
					clientId: client.id,
					contactId: contact.id,
				},
				repository: clientContactDrizzleRepository(tx),
			});

			expect(result.isSuccess).toBe(true);
			expect(result.value.id).toBe(contact.id);
			expect(result.value.clientId).toBe(client.id);
			expect(result.value.name).toBe("María López");
			expect(result.value.email).toBe("maria@example.com");
			expect(result.value.phoneNumber).toBe("+5215551234567");
			expect(result.value.createdAt).toBe(contact.createdAt.toISOString());
		});
	});

	test("Should return CLIENT_CONTACT_NOT_FOUND when the contact belongs to another client", async () => {
		await runTestInTransaction(async (tx) => {
			const workspaceId = await seedWorkspace(tx);
			const client = await seedClient(tx, { workspaceId });
			const otherClient = await seedClient(tx, { workspaceId });
			const contact = await seedClientContact(tx, {
				clientId: otherClient.id,
			});

			const result = await getClientContactHandler({
				query: {
					workspaceId,
					clientId: client.id,
					contactId: contact.id,
				},
				repository: clientContactDrizzleRepository(tx),
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(
				ClientContactErrors.CLIENT_CONTACT_NOT_FOUND.code,
			);
		});
	});

	test("Should return CLIENT_CONTACT_NOT_FOUND when the contact belongs to another workspace", async () => {
		await runTestInTransaction(async (tx) => {
			const workspaceId = await seedWorkspace(tx);
			const otherWorkspaceId = await seedWorkspace(tx);
			const otherClient = await seedClient(tx, {
				workspaceId: otherWorkspaceId,
			});
			const contact = await seedClientContact(tx, {
				clientId: otherClient.id,
			});

			const result = await getClientContactHandler({
				query: {
					workspaceId,
					clientId: otherClient.id,
					contactId: contact.id,
				},
				repository: clientContactDrizzleRepository(tx),
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(
				ClientContactErrors.CLIENT_CONTACT_NOT_FOUND.code,
			);
		});
	});

	test("Should return CLIENT_CONTACT_NOT_FOUND when the contact is deactivated", async () => {
		await runTestInTransaction(async (tx) => {
			const workspaceId = await seedWorkspace(tx);
			const client = await seedClient(tx, { workspaceId });
			const contact = await seedClientContact(tx, {
				clientId: client.id,
				deactivatedAt: new Date(),
			});

			const result = await getClientContactHandler({
				query: {
					workspaceId,
					clientId: client.id,
					contactId: contact.id,
				},
				repository: clientContactDrizzleRepository(tx),
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(
				ClientContactErrors.CLIENT_CONTACT_NOT_FOUND.code,
			);
		});
	});
});
