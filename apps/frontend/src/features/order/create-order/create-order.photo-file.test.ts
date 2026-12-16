/// <reference lib="dom" />
import { beforeEach, describe, expect, mock, test } from "bun:test";
import { MAX_ORDER_PHOTO_SIZE } from "./create-order.schema";

let compressedSize = 1024;
const calls: Array<{ file: File; options: Record<string, unknown> }> = [];

const compressMock = mock(
	async (file: File, options: Record<string, unknown>) => {
		calls.push({ file, options });
		return new File([new Uint8Array(compressedSize)], "comprimida.jpg", {
			type: "image/jpeg",
		});
	},
);

mock.module("browser-image-compression", () => ({ default: compressMock }));

const { optimizeOrderPhoto } = await import("./create-order.photo-file");

function makeFile(type: string, size: number, name = "foto.jpg") {
	return new File([new Uint8Array(size)], name, { type });
}

beforeEach(() => {
	calls.length = 0;
	compressedSize = 1024;
});

describe("optimizeOrderPhoto", () => {
	test("returns a small JPEG unchanged", async () => {
		const file = makeFile("image/jpeg", 1024);

		expect(await optimizeOrderPhoto(file)).toBe(file);
		expect(calls).toHaveLength(0);
	});

	test("returns a small PNG unchanged", async () => {
		const file = makeFile("image/png", 1024, "foto.png");

		expect(await optimizeOrderPhoto(file)).toBe(file);
		expect(calls).toHaveLength(0);
	});

	test("always converts WEBP to JPEG, even when small", async () => {
		const file = makeFile("image/webp", 1024, "foto.webp");

		const result = await optimizeOrderPhoto(file);

		expect(result.name).toBe("foto.jpg");
		expect(result.type).toBe("image/jpeg");
		expect(calls).toHaveLength(1);
		expect(calls[0]?.options).toMatchObject({
			fileType: "image/jpeg",
			maxSizeMB: 0.9,
			maxWidthOrHeight: 1600,
			initialQuality: 0.82,
			maxIteration: 10,
			useWebWorker: true,
		});
	});

	test("compresses a large JPEG and renames it to .jpg", async () => {
		const file = makeFile("image/jpeg", MAX_ORDER_PHOTO_SIZE + 1);

		const result = await optimizeOrderPhoto(file);

		expect(result.name).toBe("foto.jpg");
		expect(result.type).toBe("image/jpeg");
		expect(calls).toHaveLength(1);
	});

	test("throws when the compressed image is still too large", async () => {
		compressedSize = MAX_ORDER_PHOTO_SIZE + 1;
		const file = makeFile("image/jpeg", MAX_ORDER_PHOTO_SIZE + 1);

		expect(optimizeOrderPhoto(file)).rejects.toThrow(
			"La imagen no puede superar 1 MB.",
		);
	});

	test("throws the schema message for unsupported formats", async () => {
		const file = makeFile("text/plain", 10, "nota.txt");

		expect(optimizeOrderPhoto(file)).rejects.toThrow(
			"Selecciona una imagen JPG, PNG o WEBP.",
		);
		expect(calls).toHaveLength(0);
	});
});
