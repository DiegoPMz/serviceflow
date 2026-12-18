import type { PublicAssetStorage } from "@serviceflow/backend/shared/object-storage/storage-service";
import { Result } from "@serviceflow/backend/shared/result";
import { UserErrors } from "../user/common/user.errors";
import type { UserRepository } from "../user/common/user-repository";
import { workspaceErrors } from "./common/workspace.errors";
import { workspaceInvitationErrors } from "./common/workspace-invitation.errors";
import type { InvitationRole } from "./common/workspace-invitation.model";
import type { WorkspaceInvitationRepository } from "./common/workspace-invitation-repository";
import { hashWorkspaceInvitationToken } from "./common/workspace-invitation-token";
import type { WorkspaceRepository } from "./common/workspace-repository";

export type WorkspaceInvitationDetailsStatus =
	| "pending"
	| "expired"
	| "accepted"
	| "rejected"
	| "cancelled";

export interface WorkspaceInvitationDetailsDto {
	readonly workspaceId: string;
	readonly workspaceName: string;
	readonly workspaceLogoUrl: string | null;
	readonly role: InvitationRole;
	readonly status: WorkspaceInvitationDetailsStatus;
	readonly expiresAt: string;
}

interface GetWorkspaceInvitationQuery {
	userId: string;
	token: string;
}

interface GetWorkspaceInvitationHandlerProps {
	query: GetWorkspaceInvitationQuery;
	invitationRepository: WorkspaceInvitationRepository;
	userRepository: UserRepository;
	workspaceRepository: WorkspaceRepository;
	publicAssetStorage: PublicAssetStorage;
}

export const getWorkspaceInvitationHandler = async ({
	query,
	invitationRepository,
	userRepository,
	workspaceRepository,
	publicAssetStorage,
}: GetWorkspaceInvitationHandlerProps): Promise<
	Result<WorkspaceInvitationDetailsDto>
> => {
	const user = await userRepository.getById(query.userId);
	if (!user) {
		return Result.failure(UserErrors.USER_NOT_FOUND);
	}

	const invitation = await invitationRepository.findByTokenHash(
		hashWorkspaceInvitationToken(query.token),
	);

	if (!invitation) {
		return Result.failure(workspaceInvitationErrors.NOT_FOUND);
	}

	if (!invitation.isForEmail(user.email)) {
		return Result.failure(workspaceInvitationErrors.EMAIL_MISMATCH);
	}

	const workspace = await workspaceRepository.getById(invitation.workspaceId);

	if (!workspace) {
		return Result.failure(workspaceErrors.WORKSPACE_NOT_FOUND);
	}

	const status: WorkspaceInvitationDetailsStatus =
		invitation.isPending && invitation.isExpired()
			? "expired"
			: invitation.status;

	const workspaceLogoUrl = workspace.company.logoKey
		? publicAssetStorage.getPublicUrl(workspace.company.logoKey)
		: null;

	return Result.success({
		workspaceId: workspace.id,
		workspaceName: workspace.name,
		workspaceLogoUrl,
		role: invitation.role,
		status,
		expiresAt: invitation.expiresAt.toISOString(),
	});
};
