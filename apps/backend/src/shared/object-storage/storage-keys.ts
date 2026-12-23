type ImageExtension = "jpg" | "jpeg" | "png";

type StorageKeys = {
	workspaceLogo: (workspaceId: string, extension: ImageExtension) => string;
	isWorkspaceLogoKey: (workspaceId: string, key: string) => boolean;
	orderDocument: (workspaceId: string, orderId: string) => string;
};

export const storageKeys = {
	workspaceLogo: (workspaceId, extension) => {
		const timestamp = Date.now();
		return `workspaces/${workspaceId}/logo-${timestamp}.${extension}`;
	},

	isWorkspaceLogoKey: (workspaceId, key) => {
		const prefix = `workspaces/${workspaceId}/logo-`;
		if (!key.startsWith(prefix)) return false;

		const remainder = key.slice(prefix.length);
		return /^\d+\.(jpg|jpeg|png)$/.test(remainder);
	},

	orderDocument: (workspaceId, orderId) =>
		`workspaces/${workspaceId}/orders/${orderId}/document.pdf`,
} satisfies StorageKeys;
