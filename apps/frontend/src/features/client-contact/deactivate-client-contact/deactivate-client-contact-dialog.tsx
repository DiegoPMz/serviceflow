import { AlertCircle, UserX } from "lucide-react";
import type { ClientContactListItem } from "@/features/client-contact/paginated-client-contact";
import { IconContainer } from "@/shared/components/icon-container";
import {
	Alert,
	AlertDescription,
	AlertTitle,
} from "@/shared/components/ui/alert";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";
import type { Eden } from "@/shared/http/client";
import { useDeactivateClientContact } from "./deactivate-client-contact.mutation";

export interface DeactivateClientContactDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	workspaceId: string;
	clientId: string;
	eden: Eden;
	contact: ClientContactListItem | null;
}

export function DeactivateClientContactDialog({
	open,
	onOpenChange,
	workspaceId,
	clientId,
	eden,
	contact,
}: DeactivateClientContactDialogProps) {
	const mutation = useDeactivateClientContact();

	async function handleConfirm() {
		if (!contact) return;

		try {
			await mutation.mutateAsync({
				workspaceId,
				clientId,
				contactId: contact.id,
				eden,
			});

			onOpenChange(false);
		} catch {
			// El error se muestra dentro del diálogo.
		}
	}

	function handleOpenChange(nextOpen: boolean) {
		if (!nextOpen && mutation.isPending) return;

		if (!nextOpen) {
			mutation.reset();
		}

		onOpenChange(nextOpen);
	}

	return (
		<AlertDialog open={open} onOpenChange={handleOpenChange}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<IconContainer
						className="size-9"
						iconClassName="size-7"
						icon={UserX}
					/>

					<AlertDialogTitle>¿Desactivar este contacto?</AlertDialogTitle>

					<AlertDialogDescription>
						{contact
							? `"${contact.name}" dejará de estar disponible para nuevas órdenes.`
							: "El contacto dejará de estar disponible para nuevas órdenes."}
					</AlertDialogDescription>
				</AlertDialogHeader>

				{mutation.isError && (
					<Alert variant="destructive" className="py-3">
						<AlertCircle className="size-4" />
						<AlertTitle>No se pudo desactivar el contacto</AlertTitle>
						<AlertDescription>
							Intenta de nuevo o recarga la página.
						</AlertDescription>
					</Alert>
				)}

				<AlertDialogFooter className="bg-transparent">
					<AlertDialogCancel disabled={mutation.isPending}>
						Cancelar
					</AlertDialogCancel>

					<AlertDialogAction
						onClick={() => void handleConfirm()}
						disabled={mutation.isPending}
						className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
					>
						{mutation.isPending ? "Desactivando…" : "Desactivar"}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
