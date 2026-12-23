import type { Eden } from "@/shared/http/client";

export type WorkspaceLogoResult =
	| {
			status: "uploaded";
	  }
	| {
			status: "failed";
			stage: "upload-url" | "upload";
			httpStatus?: number;
	  };

type WorkspaceLogoFailure = Extract<WorkspaceLogoResult, { status: "failed" }>;

interface WorkspaceLogoFlowInput {
	workspaceId: string;
	logoFile: File;
	eden: Eden;
}

interface UploadLogoToStorageInput {
	workspaceId: string;
	logoFile: File;
	uploadUrl: string;
}

interface UploadWorkspaceLogoInput {
	logo: File;
	url: string;
}

interface UploadWorkspaceLogoResult {
	ok: boolean;
	status: number;
}

async function uploadWorkspaceLogo({
	logo,
	url,
}: UploadWorkspaceLogoInput): Promise<UploadWorkspaceLogoResult> {
	try {
		const response = await fetch(url, {
			method: "PUT",
			headers: {
				"Content-Type": logo.type,
			},
			body: logo,
		});

		return {
			ok: response.ok,
			status: response.status,
		};
	} catch (error) {
		console.error("Workspace logo upload request failed", error);

		return {
			ok: false,
			status: 0,
		};
	}
}

function getFileExtension(file: File): "jpeg" | "png" {
	switch (file.type) {
		case "image/jpeg":
			return "jpeg";

		case "image/png":
			return "png";

		default:
			throw new Error(`Unsupported image type: ${file.type}`);
	}
}

function buildLogoUploadPayload(logoFile: File) {
	return {
		fileExtension: getFileExtension(logoFile),
		mimeType: logoFile.type as "image/jpeg" | "image/png",
	};
}

function uploadUrlFailure(): WorkspaceLogoFailure {
	return {
		status: "failed",
		stage: "upload-url",
	};
}

function uploadFailure(httpStatus: number): WorkspaceLogoFailure {
	return {
		status: "failed",
		stage: "upload",
		httpStatus,
	};
}

async function uploadLogoToStorage({
	workspaceId,
	logoFile,
	uploadUrl,
}: UploadLogoToStorageInput): Promise<WorkspaceLogoFailure | null> {
	const uploadResult = await uploadWorkspaceLogo({
		logo: logoFile,
		url: uploadUrl,
	});

	if (uploadResult.ok) {
		return null;
	}

	console.error("Failed to upload workspace logo", {
		workspaceId,
		status: uploadResult.status,
	});

	return uploadFailure(uploadResult.status);
}

export async function uploadInitialWorkspaceLogo({
	workspaceId,
	logoFile,
	eden,
}: WorkspaceLogoFlowInput): Promise<WorkspaceLogoResult> {
	const { data: uploadConfig, error: uploadUrlError } = await eden.v1
		.workspaces({ workspaceId })
		.logo["upload-url"].post(buildLogoUploadPayload(logoFile));

	if (uploadUrlError) {
		console.error("Failed to get workspace logo upload URL", {
			workspaceId,
			error: uploadUrlError,
		});

		return uploadUrlFailure();
	}

	const storageFailure = await uploadLogoToStorage({
		workspaceId,
		logoFile,
		uploadUrl: uploadConfig.uploadUrl,
	});

	if (storageFailure) {
		return storageFailure;
	}

	const confirmResult = await eden.v1
		.workspaces({ workspaceId })
		.logo.confirm.post({ fileKey: uploadConfig.workspaceKey });

	if (confirmResult.error) {
		console.error("Failed to confirm the workspace logo", {
			workspaceId,
			error_code: confirmResult.error.value.code,
		});

		return uploadFailure(confirmResult.status);
	}

	return {
		status: "uploaded",
	};
}

export async function replaceWorkspaceLogo({
	workspaceId,
	logoFile,
	eden,
}: WorkspaceLogoFlowInput): Promise<WorkspaceLogoResult> {
	const { data: updateConfig, error: updateUrlError } = await eden.v1
		.workspaces({ workspaceId })
		.logo["update-url"].post(buildLogoUploadPayload(logoFile));

	if (updateUrlError) {
		console.error("Failed to get workspace logo update URL", {
			workspaceId,
			error: updateUrlError,
		});

		return uploadUrlFailure();
	}

	const storageFailure = await uploadLogoToStorage({
		workspaceId,
		logoFile,
		uploadUrl: updateConfig.uploadUrl,
	});

	if (storageFailure) {
		return storageFailure;
	}

	const updateLogo = await eden.v1
		.workspaces({ workspaceId })
		.logo.patch({ fileKey: updateConfig.workspaceKey });

	if (updateLogo.error) {
		console.error("Failed to update the workspace logo", {
			workspaceId,
			error_code: updateLogo.error.value.code,
		});

		return uploadFailure(updateLogo.status);
	}

	return {
		status: "uploaded",
	};
}
