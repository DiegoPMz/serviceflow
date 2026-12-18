import { WORKSPACE_ERROR_CODES } from "@serviceflow/error-codes";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { ArrowRight, Ban, CalendarDays, Loader2, MoveLeft } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useAcceptWorkspaceInvitation } from "@/features/workpace/accept-workspace-invitation";
import { WORKSPACE_ROLE_LABELS } from "@/features/workpace/common/workspace-role";
import { useGetWorkspaceInvitation } from "@/features/workpace/get-workspace-invitation";
import { useRejectWorkspaceInvitation } from "@/features/workpace/reject-workspace-invitation";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import type { Eden } from "@/shared/http/client";
import { ApiError } from "@/shared/lib/api-error";
import { InvitationDetails } from "./components/invitation-details";
import { InvitationShell } from "./components/invitation-shell";
import { InvitationWorkspaceAvatar } from "./components/invitation-workspace-avatar";
import {
	getRemainingDaysLabel,
	INVITATION_KNOWN_ERROR_CODES,
} from "./invitation.presentation";

export interface InvitationPageProps {
	eden: Eden;
	token: string;
}

export function InvitationPage({ eden, token }: InvitationPageProps) {
	const router = useRouter();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const acceptMutation = useAcceptWorkspaceInvitation();
	const rejectMutation = useRejectWorkspaceInvitation();
	const { data: invitation } = useGetWorkspaceInvitation(eden, { token });
	const [actionError, setActionError] = useState<string | null>(null);

	const {
		workspaceId,
		workspaceName,
		workspaceLogoUrl,
		role,
		status,
		expiresAt,
	} = invitation;
	const roleLabel = WORKSPACE_ROLE_LABELS[role];
	const isAccepting = acceptMutation.isPending;
	const isRejecting = rejectMutation.isPending;
	const isBusy = isAccepting || isRejecting;

	function handleActionError(error: unknown) {
		if (
			error instanceof ApiError &&
			(error.code === WORKSPACE_ERROR_CODES.USER_ALREADY_MEMBER ||
				error.code === WORKSPACE_ERROR_CODES.INVITATION_USER_ALREADY_MEMBER)
		) {
			toast.success("Ya eres miembro de este espacio de trabajo");
			void navigate({
				to: "/workspace/$workspaceId",
				params: { workspaceId },
			});
			return;
		}

		if (
			error instanceof ApiError &&
			INVITATION_KNOWN_ERROR_CODES.has(error.code)
		) {
			toast.error(error.message);
			void queryClient.invalidateQueries({
				queryKey: ["workspace-invitation", token],
			});
			void router.invalidate();
			return;
		}

		setActionError(
			error instanceof ApiError
				? error.message
				: "No pudimos completar la acción. Revisa tu conexión e inténtalo de nuevo.",
		);
	}

	function handleAccept() {
		setActionError(null);
		acceptMutation.mutate(
			{ eden, token, workspaceId },
			{
				onSuccess: () => {
					toast.success("Te uniste al espacio de trabajo");
					void navigate({
						to: "/workspace/$workspaceId",
						params: { workspaceId },
					});
				},
				onError: handleActionError,
			},
		);
	}

	function handleReject() {
		setActionError(null);
		rejectMutation.mutate(
			{ eden, token, workspaceId },
			{
				onSuccess: () => {
					toast.success("Invitación rechazada");
					void navigate({ to: "/" });
				},
				onError: handleActionError,
			},
		);
	}

	if (status === "cancelled") {
		return (
			<InvitationShell
				muted
				ariaLabel={`Invitación revocada a ${workspaceName}`}
				eyebrow="Acceso inactivo"
				avatar={
					<InvitationWorkspaceAvatar
						workspaceName={workspaceName}
						workspaceLogoUrl={workspaceLogoUrl}
						muted
					/>
				}
				aside={
					<>
						<InvitationDetails
							muted
							workspaceName={workspaceName}
							roleHeading="Rol asignado"
							roleLabel={roleLabel}
							metaIcon={<Ban className="size-4 shrink-0" />}
							metaLabel="Estado"
							metaValue={<span className="text-destructive">Revocada</span>}
						/>

						<Button
							variant="outline"
							size="lg"
							className="min-h-11 w-full"
							onClick={() => void navigate({ replace: true, to: "/" })}
						>
							<MoveLeft className="size-4 shrink-0" />
							Volver al inicio
						</Button>
					</>
				}
			>
				<Badge
					variant="outline"
					className="px-2.5 border-destructive/30 bg-destructive/10 text-destructive"
				>
					<span className="size-1.5 shrink-0 rounded-full bg-current" />
					Invitación revocada
				</Badge>

				<div>
					<h1 className="text-[26px] font-bold leading-[1.12] tracking-tight text-balance sm:text-3xl md:text-4xl md:leading-[1.1]">
						Esta invitación ya no está disponible.
					</h1>
					<p className="mt-3 text-sm leading-relaxed text-muted-foreground">
						El administrador de{" "}
						<strong className="wrap-break-word font-semibold text-foreground">
							{workspaceName}
						</strong>{" "}
						canceló esta invitación. Si aún necesitas unirte, pídele que te
						envíe una nueva.
					</p>
				</div>
			</InvitationShell>
		);
	}

	return (
		<InvitationShell
			ariaLabel={`Invitación a ${workspaceName}`}
			eyebrow="El siguiente capítulo, juntos."
			avatar={
				<InvitationWorkspaceAvatar
					workspaceName={workspaceName}
					workspaceLogoUrl={workspaceLogoUrl}
				/>
			}
			aside={
				<>
					<InvitationDetails
						workspaceName={workspaceName}
						roleLabel={roleLabel}
						metaIcon={<CalendarDays className="size-4 shrink-0" />}
						metaLabel="Vigencia"
						metaValue={getRemainingDaysLabel(expiresAt)}
					/>

					{actionError && (
						<p
							role="alert"
							className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
						>
							{actionError}
						</p>
					)}

					<div className="space-y-3">
						<div className="space-y-2">
							<Button
								size="lg"
								className="min-h-11 w-full"
								disabled={isBusy}
								onClick={handleAccept}
							>
								{isAccepting ? (
									<>
										<Loader2 className="size-4 shrink-0 animate-spin" />
										Aceptando…
									</>
								) : (
									<>
										Aceptar invitación
										<ArrowRight className="size-4 shrink-0" />
									</>
								)}
							</Button>

							<Button
								variant="secondary"
								size="sm"
								className="min-h-10 w-full text-muted-foreground hover:border-destructive/12 hover:bg-destructive/5 hover:text-destructive"
								disabled={isBusy}
								onClick={handleReject}
							>
								{isRejecting ? (
									<>
										<Loader2 className="size-4 shrink-0 animate-spin" />
										Rechazando…
									</>
								) : (
									"Rechazar invitación"
								)}
							</Button>
						</div>

						<p className="text-center text-[11px] leading-relaxed text-muted-foreground">
							Al unirte, los miembros del workspace podrán ver tu nombre y
							correo.
						</p>
					</div>
				</>
			}
		>
			<Badge variant="outline" className="px-2.5">
				<span className="size-1.5 shrink-0 rounded-full bg-current" />
				Invitación pendiente
			</Badge>

			<div>
				<h1 className="text-[26px] font-bold leading-[1.12] tracking-tight text-balance sm:text-3xl md:text-4xl md:leading-[1.1]">
					Tu equipo te espera.
				</h1>
				<p className="mt-3 text-sm leading-relaxed text-muted-foreground">
					Únete a{" "}
					<strong className="wrap-break-word font-semibold text-foreground">
						{workspaceName}
					</strong>{" "}
					y empieza a construir algo increíble, juntos.
				</p>
			</div>
		</InvitationShell>
	);
}
