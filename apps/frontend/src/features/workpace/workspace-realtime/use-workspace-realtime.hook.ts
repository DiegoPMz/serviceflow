import { useAuth } from "@clerk/react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouteContext, useRouter } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useGetCurrentUser } from "@/features/user/get-current-user";
import { getTeamPolicy } from "@/features/workpace/common/team-permissions";
import { clearWorkspaceCache } from "@/features/workpace/common/workspace-cache";
import { getWorkspacePermissions } from "@/features/workpace/common/workspace-permissions";
import { workspaceKeys } from "@/features/workpace/common/workspace-query-keys";
import { WORKSPACE_ROLE_LABELS } from "@/features/workpace/common/workspace-role";
import { apiConfig } from "@/shared/config/env";
import { createWorkspaceRealtimeClient } from "./workspace-realtime.client";

const WORKSPACE_ROUTE = "/_authenticated/workspace/$workspaceId";

interface UseWorkspaceRealtimeOptions {
	workspaceId: string;
}

function isCreateOrderPath(workspaceId: string, pathname: string) {
	return pathname === `/workspace/${workspaceId}/orden/nueva`;
}

export function useWorkspaceRealtime({
	workspaceId,
}: UseWorkspaceRealtimeOptions) {
	const { getToken } = useAuth();
	const { eden } = useRouteContext({ from: WORKSPACE_ROUTE });
	const { data: currentUser } = useGetCurrentUser(eden);
	const currentUserId = currentUser?.id;
	const queryClient = useQueryClient();
	const router = useRouter();

	const getTokenRef = useRef(getToken);

	useEffect(() => {
		getTokenRef.current = getToken;
	}, [getToken]);

	useEffect(() => {
		if (!currentUserId) return;

		let client: ReturnType<typeof createWorkspaceRealtimeClient> | null = null;
		let accessRevoked = false;

		const handleAccessRevoked = () => {
			if (accessRevoked) return;
			accessRevoked = true;

			client?.disconnect();

			void (async () => {
				await clearWorkspaceCache(queryClient, workspaceId);

				toast.error("Ya no tienes acceso a este espacio de trabajo.", {
					id: "workspace-access",
					description: "Un administrador te eliminó del espacio de trabajo.",
				});

				if (router.state.location.pathname.startsWith("/workspace/")) {
					await router.navigate({ to: "/", replace: true });
				}
			})();
		};

		client = createWorkspaceRealtimeClient({
			apiUrl: apiConfig.url,
			workspaceId,
			getToken: async () => getTokenRef.current(),
			onForcedClose: handleAccessRevoked,
			onMessage: (message) => {
				switch (message.event) {
					case "MEMBER_REMOVED": {
						if (message.data.userId === currentUserId) {
							handleAccessRevoked();
							return;
						}

						void queryClient.invalidateQueries({
							queryKey: workspaceKeys.members(workspaceId),
						});
						return;
					}

					case "MEMBER_ROLE_CHANGED": {
						const { userId: affectedUserId, role } = message.data;

						if (currentUserId !== affectedUserId) {
							void queryClient.invalidateQueries({
								queryKey: workspaceKeys.members(workspaceId),
							});

							return;
						}

						getTeamPolicy(role).canManageTeam
							? void queryClient.invalidateQueries({
									queryKey: workspaceKeys.invitations(workspaceId),
								})
							: void queryClient.removeQueries({
									queryKey: workspaceKeys.invitations(workspaceId),
								});

						void Promise.all([
							queryClient.refetchQueries({
								queryKey: workspaceKeys.summary(workspaceId),
							}),
							queryClient.invalidateQueries({
								queryKey: workspaceKeys.members(workspaceId),
							}),
						]);

						toast.info("Tu rol en este espacio de trabajo cambió", {
							id: "workspace-role-changed",
							description: `Ahora eres ${WORKSPACE_ROLE_LABELS[role]}.`,
						});

						const permissions = getWorkspacePermissions(role);

						if (
							!permissions.canCreateOrders &&
							isCreateOrderPath(workspaceId, router.state.location.pathname)
						) {
							toast.warning("Tu rol ya no permite crear órdenes.", {
								id: "workspace-create-order-denied",
							});

							void router.navigate({
								to: "/workspace/$workspaceId",
								params: { workspaceId },
								replace: true,
							});
						}
					}
				}
			},
		});

		client.connect();

		return () => {
			client?.disconnect();
		};
	}, [currentUserId, workspaceId, queryClient, router]);
}
