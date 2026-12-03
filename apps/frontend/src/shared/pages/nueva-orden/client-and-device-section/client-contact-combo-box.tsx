import { ContactRound, Mail, Phone, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import type { ClientContactListItem } from "@/features/client-contact/paginated-client-contact";
import { useGetPaginatedClientContacts } from "@/features/client-contact/paginated-client-contact";
import { ComboboxStatus } from "@/shared/components/combobox-status";
import { Button } from "@/shared/components/ui/button";
import {
	Combobox,
	ComboboxContent,
	ComboboxEmpty,
	ComboboxInput,
	ComboboxItem,
	ComboboxList,
} from "@/shared/components/ui/combobox";
import type { Eden } from "@/shared/http/client";
import { useDebouncedValue } from "@/shared/lib/use-debounced-value";

export type ClientContactsComboBoxProps = {
	eden: Eden;
	workspaceId: string;
	clientId: string;
	selectedContact: ClientContactListItem | null;
	onSelect: (contact: ClientContactListItem | null) => void;
	onCreateContact?: () => void;
};

const RESULTS_LIMIT = 4;
const SEARCH_DEBOUNCE_MS = 400;

export function ClientContactsComboBox({
	eden,
	workspaceId,
	clientId,
	selectedContact,
	onSelect,
	onCreateContact,
}: ClientContactsComboBoxProps) {
	const [search, setSearch] = useState("");
	const [inputValue, setInputValue] = useState(selectedContact?.name ?? "");
	const debouncedSearch = useDebouncedValue(search, SEARCH_DEBOUNCE_MS);

	useEffect(() => {
		setInputValue(selectedContact?.name ?? "");
	}, [selectedContact]);

	const { data, isPending, isError, isFetching, refetch } =
		useGetPaginatedClientContacts(eden, {
			workspaceId,
			clientId,
			limit: RESULTS_LIMIT,
			orderBy: "name",
			direction: "asc",
			search: debouncedSearch.trim() || undefined,
		});

	const contacts = data?.pages[0]?.items ?? [];
	const hasMore = data?.pages[0]?.hasNextPage ?? false;

	return (
		<Combobox
			items={contacts}
			filter={null}
			value={selectedContact}
			isItemEqualToValue={(
				item: ClientContactListItem,
				value: ClientContactListItem,
			) => item.id === value.id}
			itemToStringLabel={(contact: ClientContactListItem) => contact.name}
			itemToStringValue={(contact: ClientContactListItem) => contact.id}
			inputValue={inputValue}
			onInputValueChange={(value, { reason }) => {
				setInputValue(value);

				if (reason === "input-change") {
					setSearch(value);
				} else if (reason === "input-clear") {
					setSearch("");
				}
			}}
			onValueChange={(contact) => {
				setSearch("");
				onSelect(contact ?? null);
			}}
		>
			<ComboboxInput
				placeholder="Buscar contacto por nombre, teléfono o correo..."
				className="w-full"
				showClear
			/>

			<ComboboxContent>
				<ComboboxEmpty>
					{isError
						? "No pudimos cargar los contactos."
						: isPending
							? "Buscando contactos…"
							: "No se encontraron contactos."}
				</ComboboxEmpty>

				<ComboboxList>
					{(contact: ClientContactListItem) => (
						<ComboboxItem
							key={contact.id}
							value={contact}
							className="gap-2.5 py-2.5"
						>
							<div className="min-w-0 flex-1 space-y-2">
								<div className="flex items-center gap-1">
									<ContactRound className="size-3 text-primary" />

									<p className="truncate text-sm font-medium leading-none">
										{contact.name}
									</p>
								</div>

								<div className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
									<Phone className="size-3 shrink-0" />

									<span className="truncate">
										{contact.phoneNumber || "Sin teléfono"}
									</span>

									<span className="shrink-0 text-border">·</span>

									<Mail className="size-3 shrink-0" />

									<span className="truncate">
										{contact.email || "Sin correo"}
									</span>
								</div>
							</div>
						</ComboboxItem>
					)}
				</ComboboxList>

				<ComboboxStatus
					isError={isError}
					isFetching={isFetching}
					isPending={isPending}
					hasMore={hasMore}
					onRetry={() => void refetch()}
					hasMoreMessage="Hay más coincidencias. Escribe para afinar la búsqueda."
				/>
				<div className="border-t border-border/70 p-1">
					<Button
						type="button"
						variant="ghost"
						size="sm"
						className="w-full justify-start"
						onClick={onCreateContact}
					>
						<Plus className="size-4" />
						Crear nuevo contacto
					</Button>
				</div>
			</ComboboxContent>
		</Combobox>
	);
}
