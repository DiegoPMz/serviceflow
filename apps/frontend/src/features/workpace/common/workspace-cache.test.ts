import { describe, expect, test } from "bun:test";
import { QueryClient } from "@tanstack/react-query";
import { clearWorkspaceCache } from "./workspace-cache";

const WORKSPACE_ID = "workspace-1";
const OTHER_WORKSPACE_ID = "workspace-2";

describe("clearWorkspaceCache", () => {
	test("cancels in-flight requests and clears workspace scoped cache", async () => {
		const queryClient = new QueryClient();

		let abortSignal: AbortSignal | undefined;
		const inFlight = queryClient
			.query({
				queryKey: ["orders", WORKSPACE_ID],
				queryFn: ({ signal }) => {
					abortSignal = signal;

					return new Promise<never>((_, reject) => {
						signal.addEventListener("abort", () => {
							reject(new DOMException("Aborted", "AbortError"));
						});
					});
				},
				retry: false,
			})
			.catch(() => undefined);

		queryClient.setQueryData(["workspace-summary", WORKSPACE_ID], {
			id: WORKSPACE_ID,
			userRole: "admin",
		});
		queryClient.setQueryData(["workspace-summary", OTHER_WORKSPACE_ID], {
			id: OTHER_WORKSPACE_ID,
			userRole: "admin",
		});
		queryClient.setQueryData(["workspaces", "paginated", { limit: 10 }], {
			pages: [],
			pageParams: [],
		});

		await clearWorkspaceCache(queryClient, WORKSPACE_ID);
		await inFlight;

		expect(abortSignal?.aborted).toBe(true);
		expect(queryClient.getQueryData(["orders", WORKSPACE_ID])).toBeUndefined();
		expect(
			queryClient.getQueryData(["workspace-summary", WORKSPACE_ID]),
		).toBeUndefined();
		expect(
			queryClient.getQueryData(["workspace-summary", OTHER_WORKSPACE_ID]),
		).toBeDefined();
		expect(
			queryClient.getQueryData(["workspaces", "paginated", { limit: 10 }]),
		).toBeUndefined();
	});
});
