import type { Eden } from "@/shared/http/client";
import {
	uploadInitialWorkspaceLogo,
	type WorkspaceLogoResult,
} from "../common/workspace-logo";
import type { CreateWorkspaceInput } from "./create-workspace.schema";

export type { WorkspaceLogoResult } from "../common/workspace-logo";

export interface CreateWorkspaceUseCaseInput {
	workspaceData: CreateWorkspaceInput;
	eden: Eden;
}

export interface CreateWorkspaceUseCaseResult {
	workspaceId: string;
	logo: WorkspaceLogoResult;
}

export async function createWorkspace({
	workspaceData,
	eden,
}: CreateWorkspaceUseCaseInput): Promise<CreateWorkspaceUseCaseResult> {
	const { data: workspace, error: workspaceError } =
		await eden.v1.workspaces.post({
			...workspaceData,
		});

	if (workspaceError) {
		throw workspaceError;
	}

	const logo = await uploadInitialWorkspaceLogo({
		workspaceId: workspace.workspaceId,
		logoFile: workspaceData.logoFile,
		eden,
	});

	return {
		workspaceId: workspace.workspaceId,
		logo,
	};
}
