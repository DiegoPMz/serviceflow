import type {
	InvitationRole,
	WorkspaceInvitationStatus,
} from "./workspace-invitation.model";

export type WorkspaceInvitationReadModelStatus = Exclude<
	WorkspaceInvitationStatus,
	"cancelled"
>;

export interface WorkspaceInvitationReadModel {
	tokenHash: string;
	email: string;
	role: InvitationRole;
	status: WorkspaceInvitationReadModelStatus;
	issuedAt: string;
}
