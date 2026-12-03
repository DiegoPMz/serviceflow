import type { Eden } from "@/shared/http/client";
import { normalizeEdenError } from "@/shared/lib/normalize-eden-error";

export interface DeactivateClientContactUseCaseInput {
	workspaceId: string;
	clientId: string;
	contactId: string;
	eden: Eden;
}

export async function deactivateClientContact({
	workspaceId,
	clientId,
	contactId,
	eden,
}: DeactivateClientContactUseCaseInput): Promise<void> {
	const { error } = await eden.v1
		.workspaces({ workspaceId })
		.clients({ clientId })
		.contacts({ contactId })
		.delete();

	if (error) {
		normalizeEdenError(error);
	}
}
