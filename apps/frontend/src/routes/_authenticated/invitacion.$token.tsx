import { WORKSPACE_ERROR_CODES } from "@serviceflow/error-codes";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { toast } from "sonner";
import { getWorkspaceInvitationQueryOptions } from "@/features/workpace/get-workspace-invitation";
import { ApiError } from "@/shared/lib/api-error";
import {
	InvitationErrorPage,
	InvitationPage,
	InvitationPageSkeleton,
} from "@/shared/pages/invitation";

export const Route = createFileRoute("/_authenticated/invitacion/$token")({
	loader: async ({ context, params }) => {
		const invitation = await context.queryClient.query(
			getWorkspaceInvitationQueryOptions(context.eden, { token: params.token }),
		);

		if (invitation.status === "accepted") {
			throw redirect({
				to: "/workspace/$workspaceId",
				params: { workspaceId: invitation.workspaceId },
			});
		}

		if (invitation.status === "rejected") {
			toast.error("Esta invitación ya fue rechazada.");
			throw redirect({ to: "/" });
		}

		if (invitation.status === "expired") {
			toast.error("La invitación expiró. Pide una nueva al administrador.");
			throw redirect({ to: "/" });
		}

		return invitation;
	},
	onError: (error: unknown) => {
		if (!(error instanceof ApiError)) {
			return;
		}

		if (error.code === WORKSPACE_ERROR_CODES.INVITATION_EMAIL_MISMATCH) {
			toast.error("Esta invitación fue enviada a otro correo.", {
				description: "Inicia sesión con la cuenta correcta para continuar.",
			});
			throw redirect({ to: "/" });
		}

		if (
			error.code === WORKSPACE_ERROR_CODES.INVITATION_NOT_FOUND ||
			error.code === WORKSPACE_ERROR_CODES.NOT_FOUND
		) {
			toast.error(
				"Este enlace de invitación no es válido o ya no está disponible.",
			);
			throw redirect({ to: "/" });
		}
	},
	component: InvitationRoute,
	errorComponent: InvitationErrorPage,
	pendingComponent: InvitationPageSkeleton,
	pendingMs: 200,
});

function InvitationRoute() {
	const { eden } = Route.useRouteContext();
	const { token } = Route.useParams();

	return <InvitationPage eden={eden} token={token} />;
}
