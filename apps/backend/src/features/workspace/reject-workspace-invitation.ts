import { Result, Success } from "@serviceflow/backend/shared/result";
import { UserErrors } from "../user/common/user.errors";
import type { UserRepository } from "../user/common/user-repository";
import { workspaceInvitationErrors } from "./common/workspace-invitation.errors";
import type { WorkspaceInvitationRepository } from "./common/workspace-invitation-repository";
import { hashWorkspaceInvitationToken } from "./common/workspace-invitation-token";

interface RejectWorkspaceInvitationCommand {
	token: string;
	userId: string;
}

interface RejectWorkspaceInvitationHandlerProps {
	command: RejectWorkspaceInvitationCommand;
	invitationRepository: WorkspaceInvitationRepository;
	userRepository: UserRepository;
}

export const rejectWorkspaceInvitationHandler = async ({
	command,
	invitationRepository,
	userRepository,
}: RejectWorkspaceInvitationHandlerProps): Promise<Result<Success>> => {
	const { token, userId } = command;
	const tokenHash = hashWorkspaceInvitationToken(token);

	const [user, invitation] = await Promise.all([
		userRepository.getById(userId),
		invitationRepository.findByTokenHash(tokenHash),
	]);

	if (!user) {
		return Result.failure(UserErrors.USER_NOT_FOUND);
	}

	if (!invitation) {
		return Result.failure(workspaceInvitationErrors.NOT_FOUND);
	}

	if (!invitation.isForEmail(user.email)) {
		return Result.failure(workspaceInvitationErrors.EMAIL_MISMATCH);
	}

	const now = new Date();
	const rejectResult = invitation.reject(now);
	if (rejectResult.isFailure) {
		return Result.failure(rejectResult.error);
	}

	const updated = await invitationRepository.updateIfPending(invitation, {
		requireNotExpiredAt: now,
	});

	if (!updated) {
		return Result.failure(workspaceInvitationErrors.STATE_CHANGED);
	}

	return Success.toResult();
};
