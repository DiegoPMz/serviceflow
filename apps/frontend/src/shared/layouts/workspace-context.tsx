import type { WorkspaceSummaryDto } from "@serviceflow/backend/features/workspace/get-workspace-summary";
import type { PaginatedWorkspacesDto } from "@serviceflow/backend/features/workspace/paginated-workspaces";
import { useNavigate } from "@tanstack/react-router";
import {
	createContext,
	type ReactNode,
	use,
	useCallback,
	useMemo,
} from "react";
import {
	getWorkspacePermissions,
	type WorkspacePermissions,
} from "@/features/workpace/common/workspace-permissions";
import { useGetWorkspaceSummary } from "@/features/workpace/get-workspace-summary";
import { usePaginatedWorkspaces } from "@/features/workpace/paginated-workspaces";
import type { Eden } from "@/shared/http/client";

export type WorkspaceListState = {
	items: PaginatedWorkspacesDto[];
	isPending: boolean;
	isError: boolean;
	error: Error | null;
	refetch: () => void;
	hasNextPage: boolean;
	isFetchingNextPage: boolean;
	isFetchNextPageError: boolean;
	loadMore: () => void;
};

export type WorkspaceContextValue = {
	workspace: WorkspaceSummaryDto;
	permissions: WorkspacePermissions;
	workspaceList: WorkspaceListState;
	switchWorkspace: (workspaceId: string) => void;
};

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

type WorkspaceProviderProps = {
	eden: Eden;
	workspaceId: string;
	children: ReactNode;
};

export function WorkspaceProvider({
	eden,
	workspaceId,
	children,
}: WorkspaceProviderProps) {
	const { data: workspace } = useGetWorkspaceSummary(eden, { workspaceId });
	const workspaceListQuery = usePaginatedWorkspaces(eden);
	const navigate = useNavigate();

	const permissions = useMemo(
		() => getWorkspacePermissions(workspace.userRole),
		[workspace.userRole],
	);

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

	const workspaceList = useMemo<WorkspaceListState>(
		() => ({
			items,
			isPending: workspaceListQuery.isPending,
			isError: workspaceListQuery.isError,
			error: workspaceListQuery.error,
			refetch: workspaceListQuery.refetch,
			hasNextPage: workspaceListQuery.hasNextPage ?? false,
			isFetchingNextPage: workspaceListQuery.isFetchingNextPage,
			isFetchNextPageError: workspaceListQuery.isFetchNextPageError,
			loadMore,
		}),
		[
			items,
			workspaceListQuery.isPending,
			workspaceListQuery.isError,
			workspaceListQuery.error,
			workspaceListQuery.refetch,
			workspaceListQuery.hasNextPage,
			workspaceListQuery.isFetchingNextPage,
			workspaceListQuery.isFetchNextPageError,
			loadMore,
		],
	);

	const value = useMemo<WorkspaceContextValue>(
		() => ({
			workspace,
			permissions,
			workspaceList,
			switchWorkspace,
		}),
		[workspace, permissions, workspaceList, switchWorkspace],
	);

	return (
		<WorkspaceContext.Provider value={value}>
			{children}
		</WorkspaceContext.Provider>
	);
}

export function useWorkspaceContext() {
	const context = use(WorkspaceContext);

	if (!context) {
		throw new Error(
			"useWorkspaceContext debe usarse dentro de <WorkspaceProvider />",
		);
	}

	return context;
}
