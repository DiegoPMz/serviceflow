import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Eden } from "@/shared/http/client";
import { normalizeEdenError } from "@/shared/lib/normalize-eden-error";

export interface AcceptWorkspaceInvitationInput {
	eden: Eden;
	token: string;
	workspaceId: string;
}

export async function acceptWorkspaceInvitation({
	eden,
	token,
}: AcceptWorkspaceInvitationInput): Promise<void> {
	const { error } = await eden.v1.workspaces
		.invitations({ token })
		.accept.post();

	if (error) normalizeEdenError(error);
}

export function useAcceptWorkspaceInvitation() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: acceptWorkspaceInvitation,
		onSuccess: async (_result, variables) => {
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["workspaces"] }),
				queryClient.invalidateQueries({
					queryKey: ["workspace-summary", variables.workspaceId],
				}),
			]);
		},
	});
}
