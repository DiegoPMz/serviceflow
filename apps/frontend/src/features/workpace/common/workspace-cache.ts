import type { QueryClient } from "@tanstack/react-query";

export async function clearWorkspaceCache(
	queryClient: QueryClient,
	workspaceId: string,
): Promise<void> {
	const belongsToWorkspace = (query: { queryKey: readonly unknown[] }) =>
		query.queryKey.includes(workspaceId);

	await queryClient.cancelQueries({ predicate: belongsToWorkspace });
	queryClient.removeQueries({ predicate: belongsToWorkspace });
	queryClient.removeQueries({ queryKey: ["workspaces"] });
}
