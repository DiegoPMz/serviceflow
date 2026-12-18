import type { WorkspaceRole } from "@/features/workpace/common/workspace-role";

export type WorkspaceInvitationStatus =
	| "pending"
	| "expired"
	| "accepted"
	| "rejected"
	| "cancelled";

export interface WorkspaceInvitationDetails {
	readonly workspaceId: string;
	readonly workspaceName: string;
	readonly workspaceLogoUrl: string | null;
	readonly role: Exclude<WorkspaceRole, "owner">;
	readonly status: WorkspaceInvitationStatus;
	readonly expiresAt: string;
}
