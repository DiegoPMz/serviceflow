import {
	infiniteQueryOptions,
	keepPreviousData,
	useInfiniteQuery,
} from "@tanstack/react-query";
import type { Eden } from "@/shared/http/client";
import { normalizeEdenError } from "@/shared/lib/normalize-eden-error";

interface Props {
	workspaceId: string;
	clientId: string;
	limit: number;
	orderBy: "name" | "createdAt" | "id";
	direction: "asc" | "desc";
	search?: string;
}

export const paginatedClientContactsInfiniteQueryOptions = (
	eden: Eden,
	{ workspaceId, clientId, limit, orderBy, direction, search }: Props,
) =>
	infiniteQueryOptions({
		queryKey: [
			"client-contacts",
			"paginated",
			workspaceId,
			clientId,
			{ limit, orderBy, direction, search },
		],
		queryFn: async ({ pageParam, signal }) => {
			const { data, error } = await eden.v1
				.workspaces({ workspaceId })
				.clients({ clientId })
				.contacts.get({
					query: {
						limit,
						cursor: pageParam,
						orderBy: orderBy as unknown as undefined,
						direction,
						search,
					},
					fetch: { signal },
				});

			if (error) normalizeEdenError(error);
			return data;
		},
		initialPageParam: undefined as string | undefined,
		getNextPageParam: (lastPage) =>
			lastPage.hasNextPage ? lastPage.cursor : undefined,
		placeholderData: keepPreviousData,
		staleTime: 20 * 60 * 1000,
		gcTime: 30 * 60 * 1000,
	});

export function useGetPaginatedClientContacts(eden: Eden, props: Props) {
	return useInfiniteQuery(
		paginatedClientContactsInfiniteQueryOptions(eden, props),
	);
}
