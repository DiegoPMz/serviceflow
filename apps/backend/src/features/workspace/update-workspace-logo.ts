import { storageKeys } from "@serviceflow/backend/shared/object-storage/storage-keys";
import type { PublicAssetStorage } from "@serviceflow/backend/shared/object-storage/storage-service";
import { Result, Updated } from "@serviceflow/backend/shared/result";
import { workspaceErrors } from "./common/workspace.errors";
import type { WorkspaceRepository } from "./common/workspace-repository";

export interface UpdateWorkspaceLogoCommand {
	workspaceId: string;
	fileKey: string;
}

interface UpdateWorkspaceLogoHandlerProps {
	command: UpdateWorkspaceLogoCommand;
	workspaceRepository: WorkspaceRepository;
	publicAssetStorage: PublicAssetStorage;
}

export const updateWorkspaceLogoHandler = async ({
	command,
	workspaceRepository,
	publicAssetStorage,
}: UpdateWorkspaceLogoHandlerProps): Promise<Result<Updated>> => {
	const workspace = await workspaceRepository.getById(command.workspaceId);

	if (!workspace) {
		return Result.failure(workspaceErrors.WORKSPACE_NOT_FOUND);
	}

	const previousLogoKey = workspace.company.logoKey;

	if (previousLogoKey === null) {
		return Result.failure(workspaceErrors.LOGO_NOT_REGISTERED);
	}

	if (!storageKeys.isWorkspaceLogoKey(command.workspaceId, command.fileKey)) {
		return Result.failure(workspaceErrors.LOGO_FILE_NOT_FOUND);
	}

	const logoExists = await publicAssetStorage.fileExists(command.fileKey);

	if (!logoExists) {
		return Result.failure(workspaceErrors.LOGO_FILE_NOT_FOUND);
	}

	const updateResult = workspace.updateLogoKey(command.fileKey);

	if (updateResult.isFailure) {
		return Result.failure(updateResult.error);
	}

	await workspaceRepository.update(workspace);

	if (previousLogoKey !== command.fileKey) {
		try {
			await publicAssetStorage.deleteFile(previousLogoKey);
		} catch (error) {
			console.error("Failed to delete previous workspace logo", {
				workspaceId: command.workspaceId,
				previousLogoKey,
				error,
			});
		}
	}

	return Updated.toResult();
};
