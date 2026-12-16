import type { RefObject } from "react";
import { useCallback, useEffect, useRef, useState } from "react";

export type CameraStatus = "idle" | "requesting" | "ready" | "error";

export type CameraErrorCode =
	| "UNSUPPORTED"
	| "INSECURE_CONTEXT"
	| "PERMISSION_DENIED"
	| "DEVICE_NOT_FOUND"
	| "DEVICE_IN_USE"
	| "CONSTRAINTS_NOT_SATISFIED"
	| "CAPTURE_FAILED"
	| "UNKNOWN";

export interface CameraError {
	code: CameraErrorCode;
	message: string;
}

export interface UseCameraCaptureOptions {
	facingMode?: "user" | "environment";
}

export interface UseCameraCaptureReturn {
	videoRef: RefObject<HTMLVideoElement | null>;
	status: CameraStatus;
	error: CameraError | null;
	start: () => Promise<void>;
	capture: () => Promise<Blob>;
	stop: () => void;
}

const DEFAULT_FACING_MODE: NonNullable<UseCameraCaptureOptions["facingMode"]> =
	"environment";
const CAPTURE_MIME_TYPE = "image/jpeg";
const CAPTURE_QUALITY = 0.9;
const HAVE_METADATA = 1;

function cameraError(code: CameraErrorCode, message: string): CameraError {
	return { code, message };
}

function isCameraError(value: unknown): value is CameraError {
	if (typeof value !== "object" || value === null) return false;

	const candidate = value as Partial<CameraError>;
	return (
		typeof candidate.code === "string" && typeof candidate.message === "string"
	);
}

function toCameraError(error: unknown): CameraError {
	if (error instanceof DOMException) {
		switch (error.name) {
			case "NotAllowedError":
			case "SecurityError":
				return cameraError(
					"PERMISSION_DENIED",
					"No se concedió permiso para acceder a la cámara.",
				);
			case "NotFoundError":
			case "DevicesNotFoundError":
				return cameraError(
					"DEVICE_NOT_FOUND",
					"No se encontró una cámara disponible.",
				);
			case "NotReadableError":
			case "TrackStartError":
				return cameraError(
					"DEVICE_IN_USE",
					"La cámara está en uso o no se puede leer.",
				);
			case "OverconstrainedError":
			case "ConstraintNotSatisfiedError":
				return cameraError(
					"CONSTRAINTS_NOT_SATISFIED",
					"La cámara no cumple con las restricciones solicitadas.",
				);
		}
	}

	if (isCameraError(error)) return error;

	return cameraError(
		"UNKNOWN",
		error instanceof Error && error.message
			? error.message
			: "Error desconocido al acceder a la cámara.",
	);
}

function stopTracks(stream: MediaStream | null) {
	stream?.getTracks().forEach((track) => {
		track.stop();
	});
}

function isVideoReady(video: HTMLVideoElement): boolean {
	return (
		video.readyState >= HAVE_METADATA &&
		video.videoWidth > 0 &&
		video.videoHeight > 0
	);
}

async function playVideo(video: HTMLVideoElement): Promise<void> {
	if (typeof video.play !== "function") return;

	try {
		await video.play();
	} catch {
		throw cameraError(
			"CAPTURE_FAILED",
			"No se pudo iniciar la reproducción del video de la cámara.",
		);
	}
}

function waitForVideoReady(
	video: HTMLVideoElement,
	signal: AbortSignal,
): Promise<void> {
	if (isVideoReady(video)) return playVideo(video);

	return new Promise<void>((resolve, reject) => {
		let settled = false;

		function cleanup() {
			video.removeEventListener("loadedmetadata", handleLoadedMetadata);
			video.removeEventListener("error", handleVideoError);
			signal.removeEventListener("abort", handleAbort);
		}

		function handleLoadedMetadata() {
			if (!isVideoReady(video)) return;
			if (settled) return;

			settled = true;
			cleanup();
			void playVideo(video).then(resolve, reject);
		}

		function handleVideoError() {
			rejectWith(
				cameraError(
					"CAPTURE_FAILED",
					"No se pudo reproducir el stream de la cámara.",
				),
			);
		}

		function handleAbort() {
			rejectWith(
				cameraError("CAPTURE_FAILED", "La captura de la cámara se canceló."),
			);
		}

		function rejectWith(error: CameraError) {
			if (settled) return;

			settled = true;
			cleanup();
			reject(error);
		}

		video.addEventListener("loadedmetadata", handleLoadedMetadata);
		video.addEventListener("error", handleVideoError);
		signal.addEventListener("abort", handleAbort, { once: true });

		if (signal.aborted) handleAbort();
	});
}

/**
 * Expone el acceso a la cámara del navegador sin conocer ninguna feature.
 * El consumidor renderiza un `<video ref={videoRef} />` y decide qué hacer
 * con el `Blob` devuelto por `capture()`.
 */
export function useCameraCapture(
	options: UseCameraCaptureOptions = {},
): UseCameraCaptureReturn {
	const { facingMode = DEFAULT_FACING_MODE } = options;

	const videoRef = useRef<HTMLVideoElement | null>(null);
	const videoElementRef = useRef<HTMLVideoElement | null>(null);
	const streamRef = useRef<MediaStream | null>(null);
	const generationRef = useRef(0);
	const abortControllerRef = useRef<AbortController | null>(null);
	const mountedRef = useRef(true);
	const statusRef = useRef<CameraStatus>("idle");

	const [status, setStatus] = useState<CameraStatus>("idle");
	const [error, setError] = useState<CameraError | null>(null);

	const updateStatus = useCallback((next: CameraStatus) => {
		statusRef.current = next;
		setStatus(next);
	}, []);

	const releaseStream = useCallback(() => {
		abortControllerRef.current?.abort();
		abortControllerRef.current = null;
		stopTracks(streamRef.current);
		streamRef.current = null;

		const video = videoElementRef.current ?? videoRef.current;
		if (video) video.srcObject = null;
		videoElementRef.current = null;
	}, []);

	const stop = useCallback(() => {
		generationRef.current += 1;
		releaseStream();
		updateStatus("idle");
		setError(null);
	}, [releaseStream, updateStatus]);

	const start = useCallback(async () => {
		if (statusRef.current === "requesting" || statusRef.current === "ready") {
			return;
		}

		const generation = ++generationRef.current;
		const isCurrent = () =>
			mountedRef.current && generation === generationRef.current;

		updateStatus("requesting");
		setError(null);

		if (window.isSecureContext === false) {
			if (!isCurrent()) return;
			updateStatus("error");
			setError(
				cameraError(
					"INSECURE_CONTEXT",
					"La cámara requiere un contexto seguro (HTTPS).",
				),
			);
			return;
		}

		if (!navigator.mediaDevices?.getUserMedia) {
			if (!isCurrent()) return;
			updateStatus("error");
			setError(
				cameraError(
					"UNSUPPORTED",
					"Este navegador no admite el acceso a la cámara.",
				),
			);
			return;
		}

		const controller = new AbortController();
		abortControllerRef.current = controller;

		try {
			const stream = await navigator.mediaDevices.getUserMedia({
				video: { facingMode: { ideal: facingMode } },
				audio: false,
			});

			// La solicitud terminó después de stop() o del desmontaje.
			if (!isCurrent()) {
				stopTracks(stream);
				return;
			}

			const video = videoRef.current;
			if (!video) {
				stopTracks(stream);
				updateStatus("error");
				setError(
					cameraError(
						"CAPTURE_FAILED",
						"No hay un elemento de video donde mostrar la cámara.",
					),
				);
				return;
			}

			streamRef.current = stream;
			videoElementRef.current = video;
			video.muted = true;
			video.playsInline = true;
			video.srcObject = stream;

			await waitForVideoReady(video, controller.signal);

			if (!isCurrent()) {
				releaseStream();
				return;
			}

			abortControllerRef.current = null;
			updateStatus("ready");
		} catch (cause) {
			if (!isCurrent()) return;

			releaseStream();
			updateStatus("error");
			setError(toCameraError(cause));
		}
	}, [facingMode, releaseStream, updateStatus]);

	const capture = useCallback(async (): Promise<Blob> => {
		const video = videoRef.current;

		if (
			statusRef.current !== "ready" ||
			!video ||
			!isVideoReady(video) ||
			!streamRef.current
		) {
			throw cameraError(
				"CAPTURE_FAILED",
				"La cámara no está lista para capturar una imagen.",
			);
		}

		const canvas = document.createElement("canvas");
		canvas.width = video.videoWidth;
		canvas.height = video.videoHeight;

		const context = canvas.getContext("2d");
		if (!context) {
			throw cameraError(
				"CAPTURE_FAILED",
				"No se pudo crear el lienzo de la captura.",
			);
		}

		context.drawImage(video, 0, 0, canvas.width, canvas.height);

		try {
			const blob = await new Promise<Blob | null>((resolve) => {
				canvas.toBlob(resolve, CAPTURE_MIME_TYPE, CAPTURE_QUALITY);
			});

			if (!blob) {
				throw cameraError(
					"CAPTURE_FAILED",
					"No se pudo generar la imagen capturada.",
				);
			}

			return blob;
		} catch (cause) {
			if (isCameraError(cause)) throw cause;
			throw cameraError(
				"CAPTURE_FAILED",
				"No se pudo convertir la imagen capturada.",
			);
		}
	}, []);

	useEffect(() => {
		mountedRef.current = true;

		return () => {
			mountedRef.current = false;
			generationRef.current += 1;
			// No llamamos a stop(): en el desmontaje no debe actualizarse estado.
			releaseStream();
		};
	}, [releaseStream]);

	return { videoRef, status, error, start, capture, stop };
}
