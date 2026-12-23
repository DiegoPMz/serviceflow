import { toast } from "sonner";
import { ApiError } from "@/shared/lib/api-error";
import { isGlobalAccessError } from "@/shared/lib/handle-global-api-error";

export function notifyWorkspaceError(error: unknown, title: string) {
	if (isGlobalAccessError(error)) return;

	toast.error(title, {
		description: error instanceof ApiError ? error.message : undefined,
	});
}
