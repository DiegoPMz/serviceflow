import * as v from "valibot";

export const PHONE_REGEX: RegExp = /^[1-9]\d{9}$/;
export const PhoneSchema = v.pipe(
	v.string("Teléfono inválido."),
	v.trim(),
	v.nonEmpty("Campo obligatorio."),
	v.check(
		(value) => PHONE_REGEX.test(value),
		"Ingresa un número de teléfono válido",
	),
);

export const EmailSchema = v.pipe(
	v.string("Campo obligatorio."),
	v.trim(),
	v.email("Correo electrónico inválido."),
);

/**
 * Valida un campo de texto opcional de un formulario controlado.
 *
 * La cadena vacía representa un dato no proporcionado y se normaliza a `null`
 * en el borde de la API (ver `toNullableString`). El valor se recorta antes de
 * comprobar si está vacío para que los espacios en blanco no fallen.
 */
export function optionalText<T extends v.GenericSchema<string, string>>(
	schema: T,
	message: string,
) {
	return v.pipe(
		v.string(message),
		v.trim(),
		v.union([v.literal(""), schema], message),
	);
}
