import {
	useNavigate,
	useParams,
	useRouteContext,
} from "@tanstack/react-router";
import { useCallback, useMemo } from "react";
import { getWorkspacePermissions } from "@/features/workpace/common/workspace-permissions";
import { useGetWorkspaceSummary } from "@/features/workpace/get-workspace-summary";
import { usePaginatedWorkspaces } from "@/features/workpace/paginated-workspaces";

const WORKSPACE_ROUTE = "/_authenticated/workspace/$workspaceId";

export function useCurrentWorkspace() {
	const { eden } = useRouteContext({ from: WORKSPACE_ROUTE });
	const { workspaceId } = useParams({ from: WORKSPACE_ROUTE });
	const { data: workspace } = useGetWorkspaceSummary(eden, { workspaceId });

	return { eden, workspaceId, workspace };
}

export function useWorkspacePermissions() {
	const { workspace } = useCurrentWorkspace();

	return useMemo(
		() => getWorkspacePermissions(workspace.userRole),
		[workspace.userRole],
	);
}

export function useWorkspaceSwitcher() {
	const { eden, workspaceId, workspace } = useCurrentWorkspace();
	const workspaceListQuery = usePaginatedWorkspaces(eden);
	const navigate = useNavigate();

	const items = useMemo(
		() =>
			workspaceListQuery.data?.pages.flatMap((page) => page.items ?? []) ?? [],
		[workspaceListQuery.data],
	);

	const switchWorkspace = useCallback(
		(nextWorkspaceId: string) => {
			if (nextWorkspaceId === workspaceId) return;

			navigate({
				to: "/workspace/$workspaceId",
				params: { workspaceId: nextWorkspaceId },
			});
		},
		[navigate, workspaceId],
	);

	const loadMore = useCallback(() => {
		void workspaceListQuery.fetchNextPage();
	}, [workspaceListQuery.fetchNextPage]);

	return {
		workspace,
		workspaceList: {
			items,
			isPending: workspaceListQuery.isPending,
			isError: workspaceListQuery.isError,
			error: workspaceListQuery.error,
			refetch: workspaceListQuery.refetch,
			hasNextPage: workspaceListQuery.hasNextPage ?? false,
			isFetchingNextPage: workspaceListQuery.isFetchingNextPage,
			isFetchNextPageError: workspaceListQuery.isFetchNextPageError,
			loadMore,
		},
		switchWorkspace,
	};
}
