import { Mail, MoreVertical, Pencil, Phone, UserX } from "lucide-react";
import type { ClientContactListItem } from "@/features/client-contact/paginated-client-contact";
import { Button } from "@/shared/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";

type ClientContactItemProps = {
	contact: ClientContactListItem;
	canManage: boolean;
	onEdit: (contact: ClientContactListItem) => void;
	onDeactivate: (contact: ClientContactListItem) => void;
};

export function ClientContactItem({
	contact,
	canManage,
	onEdit,
	onDeactivate,
}: ClientContactItemProps) {
	return (
		<div className="flex min-w-0 items-center gap-3 py-3">
			<div className="min-w-0 flex-1">
				<p className="truncate text-sm font-medium">{contact.name}</p>

				<div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
					<span className="inline-flex min-w-0 items-center gap-1">
						<Phone className="size-3 shrink-0" />

						<span className="truncate">
							{contact.phoneNumber || "Sin teléfono"}
						</span>
					</span>

					<span className="inline-flex min-w-0 items-center gap-1">
						<Mail className="size-3 shrink-0" />

						<span className="truncate">{contact.email || "Sin correo"}</span>
					</span>
				</div>
			</div>

			{canManage && (
				<DropdownMenu>
					<DropdownMenuTrigger
						render={
							<Button
								variant="ghost"
								size="icon-lg"
								className="size-8 shrink-0"
								aria-label={`Acciones para ${contact.name}`}
							>
								<MoreVertical className="size-4" />
							</Button>
						}
					/>

					<DropdownMenuContent align="end" className="w-40">
						<DropdownMenuItem onClick={() => onEdit(contact)}>
							<Pencil className="size-3.5" />
							Editar
						</DropdownMenuItem>

						<DropdownMenuItem
							variant="destructive"
							onClick={() => onDeactivate(contact)}
						>
							<UserX className="size-3.5" />
							Desactivar
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			)}
		</div>
	);
}
