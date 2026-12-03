import type { Eden } from "@/shared/http/client";
import { normalizeEdenError } from "@/shared/lib/normalize-eden-error";
import { toNullableString } from "@/shared/lib/to-nullable-string";
import type { UpdateClientContactInput } from "./update-client-contact.schema";

export interface UpdateClientContactUseCaseInput {
	workspaceId: string;
	clientId: string;
	contactId: string;
	contactData: UpdateClientContactInput;
	eden: Eden;
}

export async function updateClientContact({
	workspaceId,
	clientId,
	contactId,
	contactData,
	eden,
}: UpdateClientContactUseCaseInput): Promise<void> {
	const { error } = await eden.v1
		.workspaces({ workspaceId })
		.clients({ clientId })
		.contacts({ contactId })
		.patch({
			name: contactData.name,
			email: toNullableString(contactData.email),
			phoneNumber: toNullableString(contactData.phoneNumber),
		});

	if (error) {
		normalizeEdenError(error);
	}
}
