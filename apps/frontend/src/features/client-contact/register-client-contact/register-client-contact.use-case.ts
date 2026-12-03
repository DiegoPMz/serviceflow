import type { Eden } from "@/shared/http/client";
import { normalizeEdenError } from "@/shared/lib/normalize-eden-error";
import { toNullableString } from "@/shared/lib/to-nullable-string";
import type { CreateClientContactInput } from "./register-client-contact.schema";

export interface RegisterClientContactUseCaseInput {
	workspaceId: string;
	clientId: string;
	contactData: CreateClientContactInput;
	eden: Eden;
}

export interface RegisterClientContactUseCaseResult {
	clientContactId: string;
}

export async function registerClientContact({
	workspaceId,
	clientId,
	contactData,
	eden,
}: RegisterClientContactUseCaseInput): Promise<RegisterClientContactUseCaseResult> {
	const { data, error } = await eden.v1
		.workspaces({ workspaceId })
		.clients({ clientId })
		.contacts.post({
			name: contactData.name,
			email: toNullableString(contactData.email),
			phoneNumber: toNullableString(contactData.phoneNumber),
		});

	if (error) {
		normalizeEdenError(error);
	}

	if (!data?.clientContactId) {
		throw new Error("No se recibió el ID del contacto registrado.");
	}

	return { clientContactId: data.clientContactId };
}
