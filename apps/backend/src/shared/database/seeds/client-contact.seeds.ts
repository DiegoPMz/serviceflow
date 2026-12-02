import { ulid } from "ulidx";
import type { DatabaseClient, DatabaseType } from "../client";
import { clientContacts } from "../schema";

export const seedClientContact = async (
	db: DatabaseType | DatabaseClient,
	overrides?: Partial<typeof clientContacts.$inferInsert>,
) => {
	const id = overrides?.id ?? ulid();
	const now = new Date();

	const [row] = await db
		.insert(clientContacts)
		.values({
			id,
			clientId: "",
			name: "Test Contact",
			email: `contact-${id}@example.com`,
			phoneNumber: `+52155${id.slice(-8)}`,
			deactivatedAt: null,
			createdAt: now,
			updatedAt: now,
			...overrides,
		})
		.returning();

	if (!row) throw new Error("Failed to create test client contact");
	return row;
};
