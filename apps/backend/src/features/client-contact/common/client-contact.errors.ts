import { ErrorDetails } from "@serviceflow/backend/shared/result";
import { CLIENT_CONTACT_ERROR_CODES } from "@serviceflow/error-codes";

export const ClientContactErrors = {
	CLIENT_CONTACT_CLIENT_ID_REQUIRED: new ErrorDetails(
		CLIENT_CONTACT_ERROR_CODES.CLIENT_ID_REQUIRED,
		"El ID del cliente es requerido.",
		400,
	),
	CLIENT_CONTACT_NAME_REQUIRED: new ErrorDetails(
		CLIENT_CONTACT_ERROR_CODES.NAME_REQUIRED,
		"El nombre de la persona de contacto es requerido.",
		400,
	),
	CLIENT_CONTACT_NAME_TOO_LONG: new ErrorDetails(
		CLIENT_CONTACT_ERROR_CODES.NAME_TOO_LONG,
		"El nombre de la persona de contacto no puede exceder 150 caracteres.",
		400,
	),
	CLIENT_CONTACT_EMAIL_INVALID: new ErrorDetails(
		CLIENT_CONTACT_ERROR_CODES.EMAIL_INVALID,
		"El email de la persona de contacto no tiene un formato válido.",
		400,
	),
	CLIENT_CONTACT_EMAIL_TOO_LONG: new ErrorDetails(
		CLIENT_CONTACT_ERROR_CODES.EMAIL_TOO_LONG,
		"El email de la persona de contacto no puede exceder 200 caracteres.",
		400,
	),
	CLIENT_CONTACT_PHONE_INVALID: new ErrorDetails(
		CLIENT_CONTACT_ERROR_CODES.PHONE_INVALID,
		"El teléfono de la persona de contacto debe tener formato E.164 (ej. +5215551234567).",
		400,
	),
	CLIENT_CONTACT_PHONE_TOO_LONG: new ErrorDetails(
		CLIENT_CONTACT_ERROR_CODES.PHONE_TOO_LONG,
		"El teléfono de la persona de contacto no puede exceder 20 caracteres.",
		400,
	),
	CLIENT_CONTACT_NOT_FOUND: new ErrorDetails(
		CLIENT_CONTACT_ERROR_CODES.NOT_FOUND,
		"El contacto especificado no fue encontrado para este cliente.",
		404,
	),
	CLIENT_CONTACT_ALREADY_DEACTIVATED: new ErrorDetails(
		CLIENT_CONTACT_ERROR_CODES.ALREADY_DEACTIVATED,
		"La persona de contacto ya está desactivada.",
		400,
	),
} as const;
