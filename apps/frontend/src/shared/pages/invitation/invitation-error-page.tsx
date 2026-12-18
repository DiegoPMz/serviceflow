import type { ErrorComponentProps } from "@tanstack/react-router";
import { useRouter } from "@tanstack/react-router";
import { RefreshCcw, TriangleAlert } from "lucide-react";
import { Avatar, AvatarFallback } from "@/shared/components/ui/avatar";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { InvitationShell } from "./components/invitation-shell";

export function InvitationErrorPage({ reset }: ErrorComponentProps) {
	const router = useRouter();

	function handleRetry() {
		reset();
		void router.invalidate();
	}

	return (
		<InvitationShell
			muted
			ariaLabel="No pudimos cargar la invitación"
			eyebrow="Error de conexión"
			avatar={
				<Avatar className="relative size-16 overflow-hidden border-4 border-surface-strong text-2xl sm:size-18 sm:text-3xl md:size-24 opacity-75 grayscale">
					<AvatarFallback className="rounded-[inherit] bg-destructive/10 text-destructive">
						<TriangleAlert className="size-7 sm:size-8 md:size-10" />
					</AvatarFallback>
				</Avatar>
			}
			aside={
				<>
					<div
						role="alert"
						className="flex items-start gap-2.5 rounded-2xl ring-1 ring-border/70 bg-muted/25 p-4 text-sm leading-relaxed text-muted-foreground"
					>
						<TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" />
						<p>
							Ocurrió un problema al consultar la invitación. Revisa tu conexión
							e inténtalo de nuevo.
						</p>
					</div>

					<Button
						variant="outline"
						size="lg"
						className="min-h-11 w-full"
						onClick={handleRetry}
					>
						<RefreshCcw className="size-4 shrink-0" />
						Intentar de nuevo
					</Button>
				</>
			}
		>
			<Badge
				variant="outline"
				className="px-2.5 border-destructive/30 bg-destructive/10 text-destructive"
			>
				<span className="size-1.5 shrink-0 rounded-full bg-current" />
				Carga fallida
			</Badge>

			<div>
				<h1 className="text-[26px] font-bold leading-[1.12] tracking-tight text-balance sm:text-3xl md:text-4xl md:leading-[1.1]">
					No pudimos cargar la invitación
				</h1>
				<p className="mt-3 text-sm leading-relaxed text-muted-foreground">
					No pudimos obtener la información de tu invitación.
				</p>
			</div>
		</InvitationShell>
	);
}
