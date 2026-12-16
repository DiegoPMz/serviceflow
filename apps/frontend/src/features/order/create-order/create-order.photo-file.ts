import imageCompression from "browser-image-compression";
import * as v from "valibot";
import {
	MAX_ORDER_PHOTO_SIZE,
	OrderPhotoFileSchema,
} from "./create-order.schema";

export const ORDER_PHOTO_FILE_NAME = "evidencia.jpg";

const SIZE_ERROR_MESSAGE = "La imagen no puede superar 1 MB.";

function getBaseName(name: string): string {
	const base = name.replace(/\.[^.]+$/, "");
	return base.length > 0 ? base : "evidencia";
}

function toJpegFile(blob: Blob, baseName: string): File {
	return new File([blob], `${baseName}.jpg`, {
		type: "image/jpeg",
		lastModified: Date.now(),
	});
}

/**
 * Valida y optimiza una imagen, ya venga de la cámara o del selector de archivos.
 * Devuelve siempre un File apto para el documento PDF de la orden.
 */
export async function optimizeOrderPhoto(file: File): Promise<File> {
	const validation = v.safeParse(OrderPhotoFileSchema, file);

	if (!validation.success) {
		throw new Error(validation.issues[0]?.message ?? "Imagen no válida.");
	}

	const isPassthrough =
		(file.type === "image/jpeg" || file.type === "image/png") &&
		file.size <= MAX_ORDER_PHOTO_SIZE;

	if (isPassthrough) return validation.output;

	// WEBP siempre se convierte: pdfmake 0.3.11 solo incrusta JPEG y PNG.
	const compressed = await imageCompression(file, {
		maxSizeMB: 0.9,
		maxWidthOrHeight: 1600,
		initialQuality: 0.82,
		maxIteration: 10,
		useWebWorker: true,
		fileType: "image/jpeg",
	});

	const result = toJpegFile(compressed, getBaseName(file.name));

	if (result.size > MAX_ORDER_PHOTO_SIZE) {
		throw new Error(SIZE_ERROR_MESSAGE);
	}

	return result;
}
