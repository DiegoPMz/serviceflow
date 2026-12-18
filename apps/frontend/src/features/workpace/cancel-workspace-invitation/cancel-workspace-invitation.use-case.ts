import type { Eden } from "@/shared/http/client";
import { normalizeEdenError } from "@/shared/lib/normalize-eden-error";

export interface CancelWorkspaceInvitationInput {
	workspaceId: string;
	tokenHash: string;
	eden: Eden;
}

export async function cancelWorkspaceInvitation({
	workspaceId,
	tokenHash,
	eden,
}: CancelWorkspaceInvitationInput): Promise<void> {
	const { error } = await eden.v1
		.workspaces({ workspaceId })
		.invitations({ tokenHash })
		.patch();

	if (error) normalizeEdenError(error);
}
