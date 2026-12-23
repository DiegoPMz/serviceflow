import { Result, Updated } from "@serviceflow/backend/shared/result";
import { workspaceErrors } from "./common/workspace.errors";
import type { WorkspaceRepository } from "./common/workspace-repository";

export interface UpdateWorkspaceCommand {
	workspaceId: string;
	workspaceName: string;
	companyDetails: {
		name: string;
		phone: string;
		email: string;
		address: string;
	};
}

interface UpdateWorkspaceHandlerProps {
	command: UpdateWorkspaceCommand;
	workspaceRepository: WorkspaceRepository;
}

export const updateWorkspaceHandler = async ({
	command,
	workspaceRepository,
}: UpdateWorkspaceHandlerProps): Promise<Result<Updated>> => {
	const workspace = await workspaceRepository.getById(command.workspaceId);

	if (!workspace) {
		return Result.failure(workspaceErrors.WORKSPACE_NOT_FOUND);
	}

	const updateResult = workspace.updateDetails({
		name: command.workspaceName,
		companyDetails: command.companyDetails,
	});

	if (updateResult.isFailure) {
		return Result.failure(updateResult.error);
	}

	await workspaceRepository.update(workspace);

	return Updated.toResult();
};
