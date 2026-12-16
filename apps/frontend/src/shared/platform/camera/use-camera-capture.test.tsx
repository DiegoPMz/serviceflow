/// <reference lib="dom" />
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { act, cleanup, render } from "@testing-library/react";
import {
	type CameraErrorCode,
	type UseCameraCaptureReturn,
	useCameraCapture,
} from "./use-camera-capture";

interface FakeStream {
	stream: MediaStream;
	stopped: number[];
}

function createFakeStream(trackCount = 2): FakeStream {
	const stopped: number[] = [];
	const tracks = Array.from({ length: trackCount }, (_, index) => ({
		stop: () => {
			stopped.push(index);
		},
	}));

	return {
		stream: { getTracks: () => tracks } as unknown as MediaStream,
		stopped,
	};
}

let latest: UseCameraCaptureReturn;

function Harness() {
	latest = useCameraCapture();
	// biome-ignore lint/a11y/useMediaCaption: arnés de prueba, sin contenido de audio.
	return <video ref={latest.videoRef} />;
}

function renderCamera() {
	const result = render(<Harness />);
	const video = document.querySelector("video");

	if (!video) throw new Error("No se montó el elemento <video>.");

	return { ...result, video: video as HTMLVideoElement };
}

const mediaDevicesDescriptor = Object.getOwnPropertyDescriptor(
	navigator,
	"mediaDevices",
);
const secureContextDescriptor = Object.getOwnPropertyDescriptor(
	window,
	"isSecureContext",
);
const videoDescriptors = {
	readyState: Object.getOwnPropertyDescriptor(
		HTMLVideoElement.prototype,
		"readyState",
	),
	videoWidth: Object.getOwnPropertyDescriptor(
		HTMLVideoElement.prototype,
		"videoWidth",
	),
	videoHeight: Object.getOwnPropertyDescriptor(
		HTMLVideoElement.prototype,
		"videoHeight",
	),
	play: Object.getOwnPropertyDescriptor(HTMLVideoElement.prototype, "play"),
	srcObject: Object.getOwnPropertyDescriptor(
		HTMLVideoElement.prototype,
		"srcObject",
	),
};

const srcObjectValues = new WeakMap<HTMLVideoElement, MediaStream | null>();
const canvasDescriptors = {
	getContext: Object.getOwnPropertyDescriptor(
		HTMLCanvasElement.prototype,
		"getContext",
	),
	toBlob: Object.getOwnPropertyDescriptor(
		HTMLCanvasElement.prototype,
		"toBlob",
	),
};

let captureArguments: { type?: string; quality?: number } | null = null;

function restoreDescriptor(
	target: object,
	key: string,
	descriptor: PropertyDescriptor | undefined,
) {
	if (descriptor) {
		Object.defineProperty(target, key, descriptor);
		return;
	}

	Reflect.deleteProperty(target, key);
}

function setMediaDevices(value: MediaDevices | undefined) {
	Object.defineProperty(navigator, "mediaDevices", {
		configurable: true,
		value,
	});
}

function setSecureContext(value: boolean) {
	Object.defineProperty(window, "isSecureContext", {
		configurable: true,
		value,
	});
}

function rejectWith(name: string): MediaDevices {
	return {
		getUserMedia: () =>
			Promise.reject(new DOMException("Fallo simulado", name)),
	} as unknown as MediaDevices;
}

beforeEach(() => {
	captureArguments = null;
	setSecureContext(true);

	for (const key of Object.keys(videoDescriptors)) {
		Reflect.deleteProperty(HTMLVideoElement.prototype, key);
		Object.defineProperty(HTMLVideoElement.prototype, key, {
			configurable: true,
			...descriptorDefaults[key],
		});
	}

	Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
		configurable: true,
		value: () => ({ drawImage: () => {} }),
	});

	Object.defineProperty(HTMLCanvasElement.prototype, "toBlob", {
		configurable: true,
		value: (callback: BlobCallback, type?: string, quality?: number) => {
			captureArguments = { type, quality };
			callback(new Blob(["imagen"], { type: type ?? "image/jpeg" }));
		},
	});
});

const descriptorDefaults: Record<string, PropertyDescriptor> = {
	readyState: { get: () => 1 },
	videoWidth: { get: () => 640 },
	videoHeight: { get: () => 480 },
	play: { value: () => Promise.resolve() },
	srcObject: {
		get(this: HTMLVideoElement) {
			return srcObjectValues.get(this) ?? null;
		},
		set(this: HTMLVideoElement, value: MediaStream | null) {
			srcObjectValues.set(this, value);
		},
	},
};

afterEach(() => {
	cleanup();

	restoreDescriptor(navigator, "mediaDevices", mediaDevicesDescriptor);
	restoreDescriptor(window, "isSecureContext", secureContextDescriptor);

	for (const [key, descriptor] of Object.entries(videoDescriptors)) {
		restoreDescriptor(HTMLVideoElement.prototype, key, descriptor);
	}

	for (const [key, descriptor] of Object.entries(canvasDescriptors)) {
		restoreDescriptor(HTMLCanvasElement.prototype, key, descriptor);
	}
});

describe("useCameraCapture", () => {
	test("reports UNSUPPORTED when the API is unavailable", async () => {
		setMediaDevices(undefined);
		renderCamera();

		await act(async () => {
			await latest.start();
		});

		expect(latest.status).toBe("error");
		expect(latest.error?.code).toBe("UNSUPPORTED");
	});

	test("reports INSECURE_CONTEXT without requesting permission", async () => {
		let requested = false;
		setSecureContext(false);
		setMediaDevices({
			getUserMedia: () => {
				requested = true;
				return Promise.reject(new Error("No debería llamarse"));
			},
		} as unknown as MediaDevices);
		renderCamera();

		await act(async () => {
			await latest.start();
		});

		expect(latest.status).toBe("error");
		expect(latest.error?.code).toBe("INSECURE_CONTEXT");
		expect(requested).toBe(false);
	});

	const deniedCases: Array<[string, CameraErrorCode]> = [
		["NotAllowedError", "PERMISSION_DENIED"],
		["NotFoundError", "DEVICE_NOT_FOUND"],
		["NotReadableError", "DEVICE_IN_USE"],
		["OverconstrainedError", "CONSTRAINTS_NOT_SATISFIED"],
	];

	for (const [name, code] of deniedCases) {
		test(`maps ${name} to ${code}`, async () => {
			setMediaDevices(rejectWith(name));
			renderCamera();

			await act(async () => {
				await latest.start();
			});

			expect(latest.status).toBe("error");
			expect(latest.error?.code).toBe(code);
		});
	}

	test("attaches the stream to the video and reaches ready only with metadata", async () => {
		const { stream, stopped } = createFakeStream();
		let constraints: MediaStreamConstraints | null = null;
		setMediaDevices({
			getUserMedia: (options: MediaStreamConstraints) => {
				constraints = options;
				return Promise.resolve(stream);
			},
		} as unknown as MediaDevices);
		const { video } = renderCamera();

		await act(async () => {
			await latest.start();
		});

		expect(latest.status).toBe("ready");
		expect(latest.error).toBeNull();
		expect(video.srcObject).toBe(stream);
		expect(video.muted).toBe(true);
		expect(video.playsInline).toBe(true);
		expect(constraints as unknown).toEqual({
			video: { facingMode: { ideal: "environment" } },
			audio: false,
		});
		expect(stopped).toEqual([]);
	});

	test("captures a JPEG Blob with quality 0.9", async () => {
		const { stream } = createFakeStream();
		setMediaDevices({
			getUserMedia: () => Promise.resolve(stream),
		} as unknown as MediaDevices);
		renderCamera();

		await act(async () => {
			await latest.start();
		});

		let blob: Blob | undefined;
		await act(async () => {
			blob = await latest.capture();
		});

		expect(blob?.type).toBe("image/jpeg");
		expect(captureArguments).toEqual({ type: "image/jpeg", quality: 0.9 });
	});

	test("capturing before ready produces CAPTURE_FAILED", async () => {
		renderCamera();

		await expect(latest.capture()).rejects.toMatchObject({
			code: "CAPTURE_FAILED",
		});
	});

	test("stop stops all tracks and clears srcObject", async () => {
		const { stream, stopped } = createFakeStream(3);
		setMediaDevices({
			getUserMedia: () => Promise.resolve(stream),
		} as unknown as MediaDevices);
		const { video } = renderCamera();

		await act(async () => {
			await latest.start();
		});

		await act(async () => {
			latest.stop();
		});

		expect(stopped).toEqual([0, 1, 2]);
		expect(video.srcObject).toBeNull();
		expect(latest.status).toBe("idle");
		expect(latest.error).toBeNull();
	});

	test("discards a stream that resolves after stop", async () => {
		const { stream, stopped } = createFakeStream();
		let resolveStream: (value: MediaStream) => void = () => {};
		setMediaDevices({
			getUserMedia: () =>
				new Promise<MediaStream>((resolve) => {
					resolveStream = resolve;
				}),
		} as unknown as MediaDevices);
		const { video } = renderCamera();

		let pending: Promise<void>;
		await act(async () => {
			pending = latest.start();
			await Promise.resolve();
		});

		await act(async () => {
			latest.stop();
		});

		await act(async () => {
			resolveStream(stream);
			await pending;
		});

		expect(stopped).toEqual([0, 1]);
		expect(video.srcObject).toBeNull();
		expect(latest.status).toBe("idle");
	});

	test("does not leave the request hanging when stop arrives before metadata", async () => {
		const { stream, stopped } = createFakeStream();
		setMediaDevices({
			getUserMedia: () => Promise.resolve(stream),
		} as unknown as MediaDevices);
		const { video } = renderCamera();

		Object.defineProperty(video, "readyState", {
			configurable: true,
			value: 0,
		});
		Object.defineProperty(video, "videoWidth", {
			configurable: true,
			value: 0,
		});
		Object.defineProperty(video, "videoHeight", {
			configurable: true,
			value: 0,
		});

		let pending: Promise<void>;
		await act(async () => {
			pending = latest.start();
			await Promise.resolve();
		});

		await act(async () => {
			latest.stop();
			await pending;
		});

		expect(stopped).toEqual([0, 1]);
		expect(video.srcObject).toBeNull();
		expect(latest.status).toBe("idle");
	});

	test("releases the active stream on unmount", async () => {
		const { stream, stopped } = createFakeStream();
		setMediaDevices({
			getUserMedia: () => Promise.resolve(stream),
		} as unknown as MediaDevices);
		const { video, unmount } = renderCamera();

		await act(async () => {
			await latest.start();
		});

		expect(latest.status).toBe("ready");

		act(() => {
			unmount();
		});

		expect(stopped).toEqual([0, 1]);
		expect(video.srcObject).toBeNull();
	});
});
