export const workspaceKeys = {
	summary: (workspaceId: string) => ["workspace-summary", workspaceId] as const,
	members: (workspaceId: string) =>
		["workspace-members", "paginated", workspaceId] as const,
	invitations: (workspaceId: string) =>
		["workspace-invitations", "paginated", workspaceId] as const,
};
