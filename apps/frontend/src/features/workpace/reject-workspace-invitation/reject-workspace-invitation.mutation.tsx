import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Eden } from "@/shared/http/client";
import { normalizeEdenError } from "@/shared/lib/normalize-eden-error";

export interface RejectWorkspaceInvitationInput {
	eden: Eden;
	token: string;
	workspaceId: string;
}

export async function rejectWorkspaceInvitation({
	eden,
	token,
}: RejectWorkspaceInvitationInput): Promise<void> {
	const { error } = await eden.v1.workspaces
		.invitations({ token })
		.reject.post();

	if (error) normalizeEdenError(error);
}

export function useRejectWorkspaceInvitation() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: rejectWorkspaceInvitation,
		onSuccess: async (_result, variables) => {
			await queryClient.invalidateQueries({
				queryKey: ["workspace-invitations"],
				predicate: (query) =>
					Array.isArray(query.queryKey) &&
					query.queryKey.includes(variables.workspaceId),
			});
		},
	});
}
