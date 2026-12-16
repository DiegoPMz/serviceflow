import { Camera, CameraOff, Loader2, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { Button } from "@/shared/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/shared/components/ui/dialog";
import { useCameraCapture } from "@/shared/platform/camera";
import {
	ORDER_PHOTO_FILE_NAME,
	optimizeOrderPhoto,
} from "../create-order.photo-file";

interface CameraCaptureDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onCapture: (file: File) => void;
	onFallback: () => void;
}

export function CameraCaptureDialog({
	open,
	onOpenChange,
	onCapture,
	onFallback,
}: CameraCaptureDialogProps) {
	const { videoRef, status, error, start, capture, stop } = useCameraCapture();
	const [isCapturing, setIsCapturing] = useState(false);
	const [captureError, setCaptureError] = useState<string | null>(null);

	useEffect(() => {
		if (!open) return;

		setCaptureError(null);
		void start();

		return () => stop();
	}, [open, start, stop]);

	async function handleCapture() {
		setIsCapturing(true);
		setCaptureError(null);

		try {
			const blob = await capture();
			const source = new File([blob], ORDER_PHOTO_FILE_NAME, {
				type: "image/jpeg",
			});
			const file = await optimizeOrderPhoto(source);

			onCapture(file);
			onOpenChange(false);
		} catch (cause) {
			setCaptureError(
				cause instanceof Error
					? cause.message
					: "No se pudo capturar la fotografía.",
			);
		} finally {
			setIsCapturing(false);
		}
	}

	function handleFallback() {
		onOpenChange(false);
		onFallback();
	}

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="border-border/70 sm:max-w-md">
				<DialogHeader className="text-left">
					<DialogTitle className="text-base font-semibold tracking-tight">
						Tomar foto del equipo
					</DialogTitle>
					<DialogDescription className="text-sm text-muted-foreground">
						Encuadra el dispositivo y captura la evidencia de la orden.
					</DialogDescription>
				</DialogHeader>

				{status === "error" ? (
					<div className="flex flex-col items-center justify-center px-4 py-6 text-center">
						<CameraOff
							className="mb-3 size-5 text-destructive"
							strokeWidth={1.7}
						/>
						<p className="text-sm font-medium tracking-tight">
							Cámara no disponible
						</p>
						<p className="mt-1 max-w-xs text-xs leading-5 text-muted-foreground">
							{error?.message ?? "No se pudo acceder a la cámara."}
						</p>
					</div>
				) : (
					<div className="relative aspect-4/3 w-full overflow-hidden rounded-lg border border-border/70 bg-muted/20">
						<video
							ref={videoRef}
							autoPlay
							muted
							playsInline
							aria-label="Vista previa de la cámara"
							className="size-full object-cover"
						/>

						{status === "ready" && (
							<div className="pointer-events-none absolute inset-4">
								<span className="absolute top-0 left-0 size-4 rounded-tl border-t-2 border-l-2 border-white/60" />
								<span className="absolute top-0 right-0 size-4 rounded-tr border-t-2 border-r-2 border-white/60" />
								<span className="absolute bottom-0 left-0 size-4 rounded-bl border-b-2 border-l-2 border-white/60" />
								<span className="absolute bottom-0 right-0 size-4 rounded-br border-b-2 border-r-2 border-white/60" />
							</div>
						)}

						{status === "requesting" && (
							<div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/80 backdrop-blur-xs">
								<div className="flex size-10 items-center justify-center rounded-xl bg-sidebar-accent text-sidebar-foreground/70">
									<Loader2 className="size-5 animate-spin" strokeWidth={1.7} />
								</div>
								<span className="text-xs font-medium text-muted-foreground">
									Activando cámara…
								</span>
							</div>
						)}
					</div>
				)}

				{captureError && (
					<Alert variant="destructive" className="py-2.5 text-xs">
						<AlertDescription>{captureError}</AlertDescription>
					</Alert>
				)}

				<DialogFooter className="bg-transparent">
					<Button
						type="button"
						variant="secondary"
						size="sm"
						onClick={() => onOpenChange(false)}
					>
						Cancelar
					</Button>

					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={handleFallback}
					>
						<Upload className="mr-2 size-4" strokeWidth={1.7} />
						Elegir archivo
					</Button>

					{status === "ready" && (
						<Button
							type="button"
							size="sm"
							onClick={() => void handleCapture()}
							disabled={isCapturing}
						>
							{isCapturing ? (
								<Loader2
									className="mr-2 size-4 animate-spin"
									strokeWidth={1.7}
								/>
							) : (
								<Camera className="mr-2 size-4" strokeWidth={1.7} />
							)}
							Capturar
						</Button>
					)}
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
