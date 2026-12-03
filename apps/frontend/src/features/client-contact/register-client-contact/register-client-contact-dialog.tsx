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
import { toNullableString } from "@/shared/lib/to-nullable-string";
import {
	registerClientContactFormOptions,
	useAppForm,
} from "./register-client-contact.form";
import { useRegisterClientContact } from "./register-client-contact.mutation";
import {
	ClientContactNameSchema,
	OptionalClientContactEmailSchema,
	OptionalClientContactPhoneSchema,
} from "./register-client-contact.schema";

export interface RegisterClientContactDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	workspaceId: string;
	clientId: string;
	eden: Eden;
	onRegistered?: (contact: ClientContactListItem) => void;
}

export function RegisterClientContactDialog({
	open,
	onOpenChange,
	workspaceId,
	clientId,
	eden,
	onRegistered,
}: RegisterClientContactDialogProps) {
	const mutation = useRegisterClientContact();

	const form = useAppForm({
		...registerClientContactFormOptions,

		onSubmit: async ({ value }) => {
			const result = await mutation.mutateAsync({
				workspaceId,
				clientId,
				contactData: value,
				eden,
			});

			const now = new Date().toISOString();

			const contact: ClientContactListItem = {
				id: result.clientContactId,
				clientId,
				name: value.name.trim(),
				email: toNullableString(value.email),
				phoneNumber: toNullableString(value.phoneNumber),
				createdAt: now,
				updatedAt: now,
			};

			form.reset();
			onOpenChange(false);
			onRegistered?.(contact);
		},
	});

	useEffect(() => {
		if (!open) form.reset();
	}, [open, form]);

	function handleOpenChange(nextOpen: boolean) {
		if (!nextOpen) {
			form.reset();
			mutation.reset();
		}

		onOpenChange(nextOpen);
	}

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Registrar contacto</DialogTitle>
					<DialogDescription>
						Agrega los datos de la persona de contacto del cliente.
					</DialogDescription>
				</DialogHeader>

				{mutation.isError && (
					<Alert variant="destructive">
						<AlertCircle className="size-4" />
						<AlertDescription>
							No se pudo registrar el contacto. Intenta de nuevo.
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
										"Guardar contacto"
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
