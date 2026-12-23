import type { PublicAssetStorage } from "@serviceflow/backend/shared/object-storage/storage-service";
import { Result } from "@serviceflow/backend/shared/result";
import { workspaceErrors } from "./common/workspace.errors";
import type { WorkspaceRepository } from "./common/workspace-repository";

export interface WorkspaceSettingsDto {
	readonly id: string;
	readonly name: string;
	readonly logoUrl: string | null;
	readonly company: {
		readonly name: string;
		readonly phone: string;
		readonly email: string;
		readonly address: string;
	};
}

interface GetWorkspaceSettingsHandlerProps {
	query: {
		workspaceId: string;
	};
	workspaceRepository: WorkspaceRepository;
	publicAssetStorage: PublicAssetStorage;
}

export const getWorkspaceSettingsHandler = async ({
	query,
	workspaceRepository,
	publicAssetStorage,
}: GetWorkspaceSettingsHandlerProps): Promise<Result<WorkspaceSettingsDto>> => {
	const workspace = await workspaceRepository.getById(query.workspaceId);

	if (!workspace) {
		return Result.failure(workspaceErrors.WORKSPACE_NOT_FOUND);
	}

	return Result.success({
		id: workspace.id,
		name: workspace.name,
		logoUrl: workspace.company.logoKey
			? publicAssetStorage.getPublicUrl(workspace.company.logoKey)
			: null,
		company: {
			name: workspace.company.name,
			phone: workspace.company.phone,
			email: workspace.company.email,
			address: workspace.company.address,
		},
	});
};
