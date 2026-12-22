import type { QueryClient } from "@tanstack/react-query";
import { workspaceKeys } from "./workspace-query-keys";

export async function invalidateTeamQueries(
	queryClient: QueryClient,
	workspaceId: string,
) {
	await Promise.all([
		queryClient.invalidateQueries({
			queryKey: workspaceKeys.members(workspaceId),
		}),
		queryClient.invalidateQueries({
			queryKey: workspaceKeys.invitations(workspaceId),
		}),
		queryClient.invalidateQueries({
			queryKey: workspaceKeys.summary(workspaceId),
		}),
	]);
}
