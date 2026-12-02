import * as v from "valibot";
import { EmailSchema, optionalText, PhoneSchema } from "@/shared/schemas";

export const ClientNameSchema = v.pipe(
	v.string("Nombre inválido."),
	v.trim(),
	v.nonEmpty("Campo obligatorio."),
	v.maxLength(150, "Máximo 150 caracteres."),
);

export const ClientEmailSchema = v.pipe(
	EmailSchema,
	v.maxLength(200, "Máximo 200 caracteres."),
);

export const ClientLocationSchema = v.pipe(
	v.string("Dirección inválida."),
	v.trim(),
	v.nonEmpty("Campo obligatorio."),
	v.maxLength(255, "Máximo 255 caracteres."),
);

/** Cadena vacía representa un dato no proporcionado en el formulario. */
export const OptionalClientEmailSchema = optionalText(
	ClientEmailSchema,
	"Correo electrónico inválido.",
);

export const OptionalClientPhoneSchema = optionalText(
	PhoneSchema,
	"Ingresa un número de teléfono válido.",
);

export const RegisterClientSchema = v.object({
	name: ClientNameSchema,
	email: OptionalClientEmailSchema,
	phoneNumber: OptionalClientPhoneSchema,
	location: ClientLocationSchema,
});

export type RegisterClientInput = v.InferInput<typeof RegisterClientSchema>;
