import { WORKSPACE_ERROR_CODES } from "@serviceflow/error-codes";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import type { Eden } from "@/shared/http/client";
import { ApiError } from "@/shared/lib/api-error";
import { normalizeEdenError } from "@/shared/lib/normalize-eden-error";
import type { WorkspaceInvitationDetails } from "./get-workspace-invitation.types";

interface Props {
	token: string;
}

export function getWorkspaceInvitationQueryOptions(
	eden: Eden,
	{ token }: Props,
) {
	return queryOptions({
		queryKey: ["workspace-invitation", token],
		queryFn: async () => {
			const { data, error } = await eden.v1.workspaces
				.invitations({ token })
				.get();

			if (error) normalizeEdenError(error);

			if (!data) {
				throw new ApiError(
					WORKSPACE_ERROR_CODES.INVITATION_NOT_FOUND,
					"Invitación no encontrada",
					404,
				);
			}

			return data as WorkspaceInvitationDetails;
		},
		staleTime: Infinity,
	});
}

export function useGetWorkspaceInvitation(eden: Eden, props: Props) {
	return useSuspenseQuery(getWorkspaceInvitationQueryOptions(eden, props));
}
