const REALTIME_WORKSPACES_PATH = "/v1/realtime/workspaces";

export function buildWorkspaceRealtimeUrl(
	apiUrl: string,
	workspaceId: string,
	token: string,
): string {
	const url = new URL(
		`${REALTIME_WORKSPACES_PATH}/${encodeURIComponent(workspaceId)}`,
		apiUrl,
	);

	url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
	url.searchParams.set("token", token);

	return url.toString();
}
