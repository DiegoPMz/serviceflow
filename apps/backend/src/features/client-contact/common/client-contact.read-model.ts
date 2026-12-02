import type { ClientContact } from "./client-contact.model";

export interface ClientContactReadModel {
	id: string;
	clientId: string;
	name: string;
	email: string | null;
	phoneNumber: string | null;
	createdAt: string;
	updatedAt: string;
}

export const toClientContactReadModel = (
	contact: ClientContact,
): ClientContactReadModel => ({
	id: contact.id,
	clientId: contact.clientId,
	name: contact.name,
	email: contact.email,
	phoneNumber: contact.phoneNumber,
	createdAt: contact.createdAt.toISOString(),
	updatedAt: contact.updatedAt.toISOString(),
});
