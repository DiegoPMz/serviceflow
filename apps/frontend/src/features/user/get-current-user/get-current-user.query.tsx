import { queryOptions, useQuery } from "@tanstack/react-query";
import type { Eden } from "@/shared/http/client";
import { normalizeEdenError } from "@/shared/lib/normalize-eden-error";

export const currentUserQueryKey = ["current-user"] as const;

export function getCurrentUserQueryOptions(eden: Eden) {
	return queryOptions({
		queryKey: currentUserQueryKey,
		queryFn: async ({ signal }) => {
			const { data, error } = await eden.v1.users.me.get({
				fetch: { signal },
			});

			if (error) normalizeEdenError(error);

			return data;
		},
		staleTime: Infinity,
	});
}

export function useGetCurrentUser(eden: Eden) {
	return useQuery(getCurrentUserQueryOptions(eden));
}
