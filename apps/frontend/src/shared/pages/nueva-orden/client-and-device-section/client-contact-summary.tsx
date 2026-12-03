import { ContactRound, Mail, Phone } from "lucide-react";
import type { ClientContactListItem } from "@/features/client-contact/paginated-client-contact";

export function ClientContactSummary({
	contact,
}: {
	contact: ClientContactListItem;
}) {
	return (
		<div className="rounded-xl border border-border/70 bg-card p-3">
			<div className="flex min-w-0 items-center gap-3">
				<div className="shrink-0 rounded-sm bg-primary p-1 text-primary-foreground">
					<ContactRound className="size-5" />
				</div>

				<div className="min-w-0 flex-1">
					<p className="truncate text-sm font-medium">{contact.name}</p>
					<p className="text-xs text-muted-foreground">Contacto seleccionado</p>
				</div>
			</div>

			<div className="mt-3 space-y-2 border-t border-border/70 pt-3">
				<div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
					<Phone className="size-3.5 shrink-0" />
					<span className="truncate text-foreground">
						{contact.phoneNumber || "Sin teléfono registrado"}
					</span>
				</div>

				<div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
					<Mail className="size-3.5 shrink-0" />
					<span className="truncate text-foreground">
						{contact.email || "Sin correo registrado"}
					</span>
				</div>
			</div>
		</div>
	);
}
