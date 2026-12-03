import * as v from "valibot";
import { EmailSchema, optionalText, PhoneSchema } from "@/shared/schemas";

export const ClientContactNameSchema = v.pipe(
	v.string("Nombre inválido."),
	v.trim(),
	v.nonEmpty("Campo obligatorio."),
	v.maxLength(150, "Máximo 150 caracteres."),
);

export const ClientContactEmailSchema = v.pipe(
	EmailSchema,
	v.maxLength(200, "Máximo 200 caracteres."),
);

/** Cadena vacía representa un dato no proporcionado en el formulario. */
export const OptionalClientContactEmailSchema = optionalText(
	ClientContactEmailSchema,
	"Correo electrónico inválido.",
);

export const OptionalClientContactPhoneSchema = optionalText(
	PhoneSchema,
	"Ingresa un número de teléfono válido.",
);
