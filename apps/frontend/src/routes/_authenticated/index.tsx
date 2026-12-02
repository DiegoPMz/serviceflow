import { createFileRoute } from "@tanstack/react-router";
import { paginatedWorkspacesInfiniteQueryOptions } from "@/features/workpace/paginated-workspaces";
import { WorkspacesLoading } from "@/shared/pages/select-workpace/workspaces-loading";
import { WorkspacesPage } from "@/shared/pages/select-workpace/workspaces-page";

export const Route = createFileRoute("/_authenticated/")({
	loader: async ({ context }) => {
		await context.queryClient.infiniteQuery(
			paginatedWorkspacesInfiniteQueryOptions({
				eden: context.eden,
			}),
		);
	},
	component: WorkspacesPage,
	pendingComponent: WorkspacesLoading,
	pendingMs: 200,
});
