/** Normaliza un campo opcional del formulario al valor nullable del backend. */
export function toNullableString(value: string | undefined): string | null {
	const trimmed = value?.trim() ?? "";

	return trimmed.length > 0 ? trimmed : null;
}
