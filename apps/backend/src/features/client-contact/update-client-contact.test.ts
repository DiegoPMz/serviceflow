import { describe, expect, test } from "bun:test";
import { clientContacts } from "@serviceflow/backend/shared/database";
import { seedClient } from "@serviceflow/backend/shared/database/seeds/client.seeds";
import { seedClientContact } from "@serviceflow/backend/shared/database/seeds/client-contact.seeds";
import { seedWorkspace } from "@serviceflow/backend/shared/database/seeds/workspace.seeds";
import { runTestInTransaction } from "@serviceflow/backend/shared/tests";
import { eq } from "drizzle-orm";
import { ClientContactErrors } from "./common/client-contact.errors";
import { clientContactDrizzleRepository } from "./common/client-contact-drizzle-repository";
import { updateClientContactHandler } from "./update-client-contact";

describe("Update-ClientContact Integration Tests", () => {
	test("Should update the contact fields", async () => {
		await runTestInTransaction(async (tx) => {
			const workspaceId = await seedWorkspace(tx);
			const client = await seedClient(tx, { workspaceId });
			const contact = await seedClientContact(tx, { clientId: client.id });

			const result = await updateClientContactHandler({
				command: {
					workspaceId,
					clientId: client.id,
					contactId: contact.id,
					name: "Nombre Actualizado",
					email: "actualizado@example.com",
					phoneNumber: "+5215511112222",
				},
				repository: clientContactDrizzleRepository(tx),
			});

			expect(result.isSuccess).toBe(true);

			const [stored] = await tx
				.select()
				.from(clientContacts)
				.where(eq(clientContacts.id, contact.id));

			expect(stored?.name).toBe("Nombre Actualizado");
			expect(stored?.email).toBe("actualizado@example.com");
			expect(stored?.phoneNumber).toBe("+5215511112222");
		});
	});

	test("Should clear email and phone when null is provided", async () => {
		await runTestInTransaction(async (tx) => {
			const workspaceId = await seedWorkspace(tx);
			const client = await seedClient(tx, { workspaceId });
			const contact = await seedClientContact(tx, { clientId: client.id });

			const result = await updateClientContactHandler({
				command: {
					workspaceId,
					clientId: client.id,
					contactId: contact.id,
					email: null,
					phoneNumber: null,
				},
				repository: clientContactDrizzleRepository(tx),
			});

			expect(result.isSuccess).toBe(true);

			const [stored] = await tx
				.select()
				.from(clientContacts)
				.where(eq(clientContacts.id, contact.id));

			expect(stored?.email).toBeNull();
			expect(stored?.phoneNumber).toBeNull();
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

			const result = await updateClientContactHandler({
				command: {
					workspaceId,
					clientId: client.id,
					contactId: contact.id,
					name: "Intento",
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
