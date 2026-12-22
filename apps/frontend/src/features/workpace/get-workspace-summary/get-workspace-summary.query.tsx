import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { workspaceKeys } from "@/features/workpace/common/workspace-query-keys";
import type { Eden } from "@/shared/http/client";
import { normalizeEdenError } from "@/shared/lib/normalize-eden-error";

interface Props {
	workspaceId: string;
}

export function getWorkspaceSummaryQueryOptions(eden: Eden, props: Props) {
	return queryOptions({
		queryKey: workspaceKeys.summary(props.workspaceId),
		queryFn: async ({ signal }) => {
			const { data, error } = await eden.v1
				.workspaces({ workspaceId: props.workspaceId })
				.get({ fetch: { signal } });

			if (error) normalizeEdenError(error);
			return data;
		},
		staleTime: Infinity,
		refetchOnWindowFocus: "always",
		refetchOnReconnect: "always",
	});
}

export function useGetWorkspaceSummary(eden: Eden, props: Props) {
	return useSuspenseQuery(getWorkspaceSummaryQueryOptions(eden, props));
}
