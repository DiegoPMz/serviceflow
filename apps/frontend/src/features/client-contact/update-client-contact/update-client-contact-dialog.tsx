import { AlertCircle, Loader2 } from "lucide-react";
import { useEffect } from "react";
import type { ClientContactListItem } from "@/features/client-contact/paginated-client-contact";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/shared/components/ui/dialog";
import {
	Field,
	FieldContent,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/shared/components/ui/field";
import { Input } from "@/shared/components/ui/input";
import type { Eden } from "@/shared/http/client";
import {
	ClientContactNameSchema,
	OptionalClientContactEmailSchema,
	OptionalClientContactPhoneSchema,
} from "../common/client-contact.schemas";
import {
	updateClientContactFormOptions,
	useAppForm,
} from "./update-client-contact.form";
import { useUpdateClientContact } from "./update-client-contact.mutation";

export interface UpdateClientContactDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	workspaceId: string;
	clientId: string;
	eden: Eden;
	contact: ClientContactListItem | null;
}

export function UpdateClientContactDialog({
	open,
	onOpenChange,
	workspaceId,
	clientId,
	eden,
	contact,
}: UpdateClientContactDialogProps) {
	const mutation = useUpdateClientContact();

	const form = useAppForm({
		...updateClientContactFormOptions,
		defaultValues: {
			name: contact?.name ?? "",
			email: contact?.email ?? "",
			phoneNumber: contact?.phoneNumber ?? "",
		},

		onSubmit: async ({ value }) => {
			if (!contact) return;

			await mutation.mutateAsync({
				workspaceId,
				clientId,
				contactId: contact.id,
				contactData: value,
				eden,
			});

			handleOpenChange(false);
		},
	});

	useEffect(() => {
		if (!contact) return;

		form.reset({
			name: contact.name,
			email: contact.email ?? "",
			phoneNumber: contact.phoneNumber ?? "",
		});
	}, [contact, form]);

	function handleOpenChange(nextOpen: boolean) {
		if (!nextOpen) {
			mutation.reset();
		}

		onOpenChange(nextOpen);
	}

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Editar contacto</DialogTitle>
					<DialogDescription>
						Actualiza los datos de la persona de contacto.
					</DialogDescription>
				</DialogHeader>

				{mutation.isError && (
					<Alert variant="destructive">
						<AlertCircle className="size-4" />
						<AlertDescription>
							No se pudo actualizar el contacto. Intenta de nuevo.
						</AlertDescription>
					</Alert>
				)}

				<form
					noValidate
					className="space-y-4"
					onSubmit={(event) => {
						event.preventDefault();
						event.stopPropagation();
						void form.handleSubmit();
					}}
				>
					<FieldGroup className="gap-4">
						<form.Field
							name="name"
							validators={{ onChange: ClientContactNameSchema }}
						>
							{(field) => {
								const hasError = field.state.meta.errors.length > 0;

								return (
									<Field data-invalid={hasError}>
										<FieldLabel htmlFor={field.name}>
											Nombre completo
										</FieldLabel>
										<FieldContent>
											<Input
												id={field.name}
												name={field.name}
												autoFocus
												placeholder="Ej. Ana Torres"
												value={field.state.value}
												onBlur={field.handleBlur}
												onChange={(event) =>
													field.handleChange(event.target.value)
												}
												aria-invalid={hasError}
											/>
											<FieldError
												className="text-xs"
												errors={[field.state.meta.errors[0]]}
											/>
										</FieldContent>
									</Field>
								);
							}}
						</form.Field>

						<form.Field
							name="phoneNumber"
							validators={{ onChange: OptionalClientContactPhoneSchema }}
						>
							{(field) => {
								const hasError = field.state.meta.errors.length > 0;

								return (
									<Field data-invalid={hasError}>
										<div className="flex items-center gap-1.5">
											<FieldLabel htmlFor={field.name}>Teléfono</FieldLabel>
											<Badge
												variant={"outline"}
												className="text-[10px] font-medium text-muted-foreground"
											>
												Opcional
											</Badge>
										</div>
										<FieldContent>
											<Input
												id={field.name}
												name={field.name}
												type="tel"
												inputMode="tel"
												placeholder="Ej. 55 1234 5678"
												value={field.state.value}
												onBlur={field.handleBlur}
												onChange={(event) =>
													field.handleChange(event.target.value)
												}
												aria-invalid={hasError}
											/>
											<FieldError
												className="text-xs"
												errors={[field.state.meta.errors[0]]}
											/>
										</FieldContent>
									</Field>
								);
							}}
						</form.Field>

						<form.Field
							name="email"
							validators={{ onChange: OptionalClientContactEmailSchema }}
						>
							{(field) => {
								const hasError = field.state.meta.errors.length > 0;

								return (
									<Field data-invalid={hasError}>
										<div className="flex items-center gap-1.5">
											<FieldLabel htmlFor={field.name}>
												Correo electrónico
											</FieldLabel>

											<Badge
												variant={"outline"}
												className="text-[10px] font-medium text-muted-foreground"
											>
												Opcional
											</Badge>
										</div>
										<FieldContent>
											<Input
												id={field.name}
												name={field.name}
												type="email"
												placeholder="contacto@empresa.com"
												value={field.state.value}
												onBlur={field.handleBlur}
												onChange={(event) =>
													field.handleChange(event.target.value)
												}
												aria-invalid={hasError}
											/>
											<FieldError
												className="text-xs"
												errors={[field.state.meta.errors[0]]}
											/>
										</FieldContent>
									</Field>
								);
							}}
						</form.Field>
					</FieldGroup>

					<DialogFooter className="bg-transparent">
						<form.Subscribe selector={(state) => state.isSubmitting}>
							{(isSubmitting) => (
								<Button
									type="button"
									variant="secondary"
									disabled={isSubmitting}
									onClick={() => handleOpenChange(false)}
								>
									Cancelar
								</Button>
							)}
						</form.Subscribe>

						<form.Subscribe
							selector={(state) =>
								[state.canSubmit, state.isSubmitting] as const
							}
						>
							{([canSubmit, isSubmitting]) => (
								<Button type="submit" disabled={!canSubmit || isSubmitting}>
									{isSubmitting ? (
										<>
											<Loader2 className="size-4 animate-spin" />
											Guardando…
										</>
									) : (
										"Guardar cambios"
									)}
								</Button>
							)}
						</form.Subscribe>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
