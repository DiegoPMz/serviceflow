import { storageKeys } from "@serviceflow/backend/shared/object-storage/storage-keys";
import type { PublicAssetStorage } from "@serviceflow/backend/shared/object-storage/storage-service";
import { Result, Updated } from "@serviceflow/backend/shared/result";
import { workspaceErrors } from "./common/workspace.errors";
import type { WorkspaceRepository } from "./common/workspace-repository";

export interface ConfirmLogoUploadCommand {
	workspaceId: string;
	fileKey: string;
}

interface ConfirmLogoUploadHandlerProps {
	command: ConfirmLogoUploadCommand;
	workspaceRepository: WorkspaceRepository;
	publicAssetStorage: PublicAssetStorage;
}

export const confirmLogoUploadHandler = async ({
	command,
	workspaceRepository,
	publicAssetStorage,
}: ConfirmLogoUploadHandlerProps): Promise<Result<Updated>> => {
	const workspace = await workspaceRepository.getById(command.workspaceId);

	if (!workspace) {
		return Result.failure(workspaceErrors.WORKSPACE_NOT_FOUND);
	}

	if (workspace.company.logoKey !== null) {
		return Result.failure(workspaceErrors.LOGO_ALREADY_EXISTS);
	}

	if (!storageKeys.isWorkspaceLogoKey(command.workspaceId, command.fileKey)) {
		return Result.failure(workspaceErrors.LOGO_FILE_NOT_FOUND);
	}

	const logoExists = await publicAssetStorage.fileExists(command.fileKey);

	if (!logoExists) {
		return Result.failure(workspaceErrors.LOGO_FILE_NOT_FOUND);
	}

	const updateResult = workspace.setInitialLogoKey(command.fileKey);

	if (updateResult.isFailure) {
		return Result.failure(updateResult.error);
	}

	await workspaceRepository.update(workspace);

	return Updated.toResult();
};
