import { Plus, Search, X } from "lucide-react";
import { useState } from "react";
import { DeactivateClientContactDialog } from "@/features/client-contact/deactivate-client-contact";
import type { ClientContactListItem } from "@/features/client-contact/paginated-client-contact";
import { useGetPaginatedClientContacts } from "@/features/client-contact/paginated-client-contact";
import { RegisterClientContactDialog } from "@/features/client-contact/register-client-contact";
import { UpdateClientContactDialog } from "@/features/client-contact/update-client-contact";
import { Button } from "@/shared/components/ui/button";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import type { Eden } from "@/shared/http/client";
import { useWorkspacePermissions } from "@/shared/layouts/use-workspace.hook";
import { useDebouncedValue } from "@/shared/lib/use-debounced-value";
import { ClientDetailEmptyState } from "../client-detail-empty-state";
import { ClientContactItem } from "./client-contact-item";
import { ClientContactsSectionSkeleton } from "./client-contacts-section-skeleton";
import { SectionError } from "./device-accordion-section-ui";

type ClientContactsSectionProps = {
	eden: Eden;
	workspaceId: string;
	clientId: string;
};

const CONTACTS_PAGE_SIZE = 5;

export function ClientContactsSection({
	eden,
	workspaceId,
	clientId,
}: ClientContactsSectionProps) {
	const permissions = useWorkspacePermissions();
	const canManage = permissions.canManageClientContacts;

	const [search, setSearch] = useState("");
	const [createOpen, setCreateOpen] = useState(false);
	const [editingContact, setEditingContact] =
		useState<ClientContactListItem | null>(null);
	const [deactivatingContact, setDeactivatingContact] =
		useState<ClientContactListItem | null>(null);

	const debouncedSearch = useDebouncedValue(search, 300);
	const normalizedSearch = debouncedSearch.trim();

	const contactsQuery = useGetPaginatedClientContacts(eden, {
		workspaceId,
		clientId,
		limit: CONTACTS_PAGE_SIZE,
		orderBy: "name",
		direction: "asc",
		search: normalizedSearch || undefined,
	});

	const contacts =
		contactsQuery.data?.pages.flatMap((page) => page.items) ?? [];

	const handleRetry = () => {
		void contactsQuery.refetch();
	};

	const handleLoadMore = () => {
		if (!contactsQuery.hasNextPage || contactsQuery.isFetching) return;

		void contactsQuery.fetchNextPage();
	};

	if (contactsQuery.isPending) {
		return <ClientContactsSectionSkeleton />;
	}

	return (
		<Card className="animate-rise min-w-0 gap-0 border-border/70 bg-card p-4 shadow-none sm:p-5">
			<CardHeader className="flex flex-row items-center justify-between gap-3 px-0 pb-4 sm:pb-5">
				<div className="min-w-0 space-y-1">
					<CardTitle className="text-sm font-semibold">
						Personas de contacto
					</CardTitle>

					<p className="text-xs text-muted-foreground">
						Contactos adicionales del cliente
					</p>
				</div>

				{canManage && (
					<Button
						variant="secondary"
						size="sm"
						onClick={() => setCreateOpen(true)}
					>
						<Plus className="size-3.5" />
						Agregar
					</Button>
				)}
			</CardHeader>

			<div className="relative mb-4">
				<Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

				<Input
					value={search}
					onChange={(event) => setSearch(event.target.value)}
					placeholder="Buscar por nombre, teléfono o correo..."
					className="h-9 pl-9 pr-9"
					aria-label="Buscar contactos"
				/>

				{search.length > 0 && (
					<Button
						type="button"
						variant="ghost"
						size="icon"
						onClick={() => setSearch("")}
						aria-label="Limpiar búsqueda"
						className="absolute right-1 top-1/2 size-7 -translate-y-1/2"
					>
						<X className="size-3.5" />
					</Button>
				)}
			</div>

			{contactsQuery.isError && contacts.length === 0 ? (
				<SectionError
					description="Ocurrió un problema al consultar los contactos de este cliente."
					onRetry={handleRetry}
				/>
			) : contacts.length === 0 ? (
				<ClientDetailEmptyState
					title={
						normalizedSearch
							? "No se encontraron contactos."
							: "Sin personas de contacto"
					}
					description={
						normalizedSearch
							? "Intenta modificar los términos de búsqueda."
							: "Agrega una persona de contacto para asociarla a las órdenes de este cliente."
					}
				/>
			) : (
				<CardContent className="min-w-0 px-0">
					<ul>
						{contacts.map((contact) => (
							<li
								key={contact.id}
								className="border-b border-border/70 last:border-b-0"
							>
								<ClientContactItem
									contact={contact}
									canManage={canManage}
									onEdit={setEditingContact}
									onDeactivate={setDeactivatingContact}
								/>
							</li>
						))}
					</ul>

					{contactsQuery.hasNextPage && (
						<div className="flex justify-center pt-2">
							<Button
								type="button"
								variant="outline"
								size="sm"
								disabled={contactsQuery.isFetchingNextPage}
								onClick={handleLoadMore}
							>
								{contactsQuery.isFetchingNextPage
									? "Cargando..."
									: "Mostrar más"}
							</Button>
						</div>
					)}
				</CardContent>
			)}

			<RegisterClientContactDialog
				open={createOpen}
				onOpenChange={setCreateOpen}
				workspaceId={workspaceId}
				clientId={clientId}
				eden={eden}
			/>

			<UpdateClientContactDialog
				open={editingContact !== null}
				onOpenChange={(open) => {
					if (!open) setEditingContact(null);
				}}
				workspaceId={workspaceId}
				clientId={clientId}
				eden={eden}
				contact={editingContact}
			/>

			<DeactivateClientContactDialog
				open={deactivatingContact !== null}
				onOpenChange={(open) => {
					if (!open) setDeactivatingContact(null);
				}}
				workspaceId={workspaceId}
				clientId={clientId}
				eden={eden}
				contact={deactivatingContact}
			/>
		</Card>
	);
}
