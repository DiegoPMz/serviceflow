import { WORKSPACE_ERROR_CODES } from "@serviceflow/error-codes";
import type { QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { clearWorkspaceCache } from "@/features/workpace/common/workspace-cache";
import { workspaceKeys } from "@/features/workpace/common/workspace-query-keys";
import { ApiError } from "./api-error";

export interface GlobalApiErrorRouter {
	state: {
		location: { pathname: string };
		matches: ReadonlyArray<{ params: Record<string, unknown> }>;
	};
	navigate(options: { to: "/"; replace?: boolean }): Promise<void> | void;
}

interface GlobalApiErrorDeps {
	queryClient: QueryClient;
	router: GlobalApiErrorRouter;
}

const ACCESS_ERROR_CODES = new Set<string>([
	WORKSPACE_ERROR_CODES.NOT_A_MEMBER,
	WORKSPACE_ERROR_CODES.INSUFFICIENT_PERMISSIONS,
]);

const WORKSPACE_PATH_PATTERN = /^\/workspace\/([^/]+)/;

export function isGlobalAccessError(error: unknown): boolean {
	return error instanceof ApiError && ACCESS_ERROR_CODES.has(error.code);
}

function getWorkspaceIdFromPathname(pathname: string): string | null {
	const match = WORKSPACE_PATH_PATTERN.exec(pathname);
	const rawWorkspaceId = match?.[1];

	if (!rawWorkspaceId) return null;

	try {
		return decodeURIComponent(rawWorkspaceId);
	} catch {
		return rawWorkspaceId;
	}
}

function getWorkspaceId(router: GlobalApiErrorRouter): string | null {
	const fromPathname = getWorkspaceIdFromPathname(
		router.state.location.pathname,
	);

	if (fromPathname) return fromPathname;

	for (let index = router.state.matches.length - 1; index >= 0; index -= 1) {
		const workspaceId = router.state.matches[index]?.params.workspaceId;

		if (typeof workspaceId === "string" && workspaceId.length > 0) {
			return workspaceId;
		}
	}

	return null;
}

function isWorkspacePath(pathname: string): boolean {
	return pathname === "/workspace" || pathname.startsWith("/workspace/");
}

export async function handleGlobalApiError(
	error: unknown,
	{ queryClient, router }: GlobalApiErrorDeps,
): Promise<void> {
	if (!(error instanceof ApiError)) return;

	const workspaceId = getWorkspaceId(router);

	if (error.code === WORKSPACE_ERROR_CODES.NOT_A_MEMBER) {
		if (workspaceId) {
			await clearWorkspaceCache(queryClient, workspaceId);
		}

		toast.error("Ya no tienes acceso a este espacio de trabajo.", {
			id: "workspace-access",
			description:
				"Un administrador te eliminó del espacio o tu acceso ya no está disponible.",
		});

		if (isWorkspacePath(router.state.location.pathname)) {
			await router.navigate({ to: "/", replace: true });
		}

		return;
	}

	if (error.code === WORKSPACE_ERROR_CODES.INSUFFICIENT_PERMISSIONS) {
		if (workspaceId) {
			await Promise.all([
				queryClient.invalidateQueries({
					queryKey: workspaceKeys.summary(workspaceId),
				}),
				queryClient.invalidateQueries({
					queryKey: workspaceKeys.members(workspaceId),
				}),
			]);
		}

		toast.error("Tu rol ya no permite esta acción.", {
			id: "workspace-permissions",
			description: error.message,
		});
	}
}
