import { describe, expect, test } from "bun:test";
import { clientContacts } from "@serviceflow/backend/shared/database";
import { seedClient } from "@serviceflow/backend/shared/database/seeds/client.seeds";
import { seedClientContact } from "@serviceflow/backend/shared/database/seeds/client-contact.seeds";
import { seedWorkspace } from "@serviceflow/backend/shared/database/seeds/workspace.seeds";
import { runTestInTransaction } from "@serviceflow/backend/shared/tests";
import { eq } from "drizzle-orm";
import { ClientContactErrors } from "./common/client-contact.errors";
import { clientContactDrizzleRepository } from "./common/client-contact-drizzle-repository";
import { deactivateClientContactHandler } from "./deactivate-client-contact";

describe("Deactivate-ClientContact Integration Tests", () => {
	test("Should logically deactivate the contact without deleting it", async () => {
		await runTestInTransaction(async (tx) => {
			const workspaceId = await seedWorkspace(tx);
			const client = await seedClient(tx, { workspaceId });
			const contact = await seedClientContact(tx, { clientId: client.id });

			const result = await deactivateClientContactHandler({
				command: {
					workspaceId,
					clientId: client.id,
					contactId: contact.id,
				},
				repository: clientContactDrizzleRepository(tx),
			});

			expect(result.isSuccess).toBe(true);

			const [stored] = await tx
				.select()
				.from(clientContacts)
				.where(eq(clientContacts.id, contact.id));

			expect(stored).toBeDefined();
			expect(stored?.deactivatedAt).toBeInstanceOf(Date);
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

			const result = await deactivateClientContactHandler({
				command: {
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

	test("Should return CLIENT_CONTACT_NOT_FOUND when the contact is already deactivated", async () => {
		await runTestInTransaction(async (tx) => {
			const workspaceId = await seedWorkspace(tx);
			const client = await seedClient(tx, { workspaceId });
			const contact = await seedClientContact(tx, {
				clientId: client.id,
				deactivatedAt: new Date(),
			});

			const result = await deactivateClientContactHandler({
				command: {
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
