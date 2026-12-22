import { WORKSPACE_ERROR_CODES } from "@serviceflow/error-codes";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { toast } from "sonner";
import { getWorkspaceSummaryQueryOptions } from "@/features/workpace/get-workspace-summary";
import { paginatedWorkspacesInfiniteQueryOptions } from "@/features/workpace/paginated-workspaces";
import { useWorkspaceRealtime } from "@/features/workpace/workspace-realtime";
import { WorkspaceShell } from "@/shared/layouts/workspace-shell";
import { WorkspaceShellSkeleton } from "@/shared/layouts/workspace-shell-skeleton";
import { ApiError } from "@/shared/lib/api-error";

export const Route = createFileRoute("/_authenticated/workspace/$workspaceId")({
	loader: async ({ context, params }) => {
		await Promise.all([
			context.queryClient.query(
				getWorkspaceSummaryQueryOptions(context.eden, {
					workspaceId: params.workspaceId,
				}),
			),

			context.queryClient
				.infiniteQuery({
					...paginatedWorkspacesInfiniteQueryOptions({ eden: context.eden }),
					retry: false,
				})
				.catch(() => {
					// El switcher muestra el error de la lista sin bloquear el layout.
				}),
		]);
	},

	onError: (error: unknown) => {
		if (!(error instanceof ApiError)) {
			return;
		}

		if (error.code === WORKSPACE_ERROR_CODES.NOT_A_MEMBER) {
			throw redirect({ to: "/" });
		}

		if (error.code === WORKSPACE_ERROR_CODES.NOT_FOUND) {
			toast.error("No pudimos acceder a este workspace.", {
				description:
					"Es posible que haya sido eliminado o que ya no tengas acceso. Te llevaremos al selector de workspaces.",
			});

			throw redirect({ to: "/" });
		}
	},
	component: RouteComponent,
	pendingComponent: WorkspaceShellSkeleton,
	pendingMs: 250,
});

function RouteComponent() {
	const { workspaceId } = Route.useParams();

	useWorkspaceRealtime({ workspaceId });

	return (
		<WorkspaceShell>
			<Outlet />
		</WorkspaceShell>
	);
}
