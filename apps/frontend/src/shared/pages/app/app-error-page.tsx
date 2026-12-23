import type { ErrorComponentProps } from "@tanstack/react-router";
import { Home, RefreshCcw } from "lucide-react";
import { MinimalHeader } from "@/shared/components/minimal-header";
import { Button } from "@/shared/components/ui/button";

export function AppErrorPage({ reset }: ErrorComponentProps) {
	return (
		<div className="min-h-screen bg-background text-foreground">
			<MinimalHeader />
			<main className="mx-auto grid min-h-[calc(100vh-64px)] max-w-6xl items-center gap-4 px-5 pb-28 pt-10 sm:min-h-[calc(100vh-72px)] sm:px-8 sm:pt-14 lg:grid-cols-[0.86fr_1.14fr] lg:gap-12 lg:py-16">
				<section className="relative z-10 max-w-md">
					<span className="inline-flex rounded-md bg-foreground px-2.5 py-1 text-xs font-bold tracking-[0.08em] text-background">
						ERROR 500
					</span>
					<h1 className="mt-6 text-[38px] font-semibold leading-[1.04] tracking-[-0.055em] sm:text-5xl">
						Estoy al tanto.
					</h1>
					<p className="mt-5 text-[15px] leading-6 text-muted-foreground sm:text-base">
						Algo inesperado interrumpió el servicio. Ya tengo registro de este
						problema y me encargaré de revisarlo. Mientras tanto, puedes
						intentarlo de nuevo en unos momentos.
					</p>
					<div className="mt-7 flex flex-col gap-2.5 min-[390px]:flex-row">
						<Button variant={"outline"} onClick={reset}>
							<RefreshCcw className="size-4" /> Intentar de nuevo
						</Button>
						<Button>
							<Home name="home" className="size-4" /> Ir al inicio
						</Button>
					</div>
				</section>
				<section className="mx-auto mt-2 w-full max-w-140 lg:mt-0">
					<ErrorIllustration />
				</section>
			</main>
		</div>
	);
}

function ErrorIllustration() {
	return (
		<svg
			viewBox="0 0 620 430"
			className="h-auto w-full"
			role="img"
			aria-label="Técnico reparando un sistema"
		>
			<path
				d="M115 120C148 43 435 42 499 120"
				fill="none"
				stroke="currentColor"
				strokeOpacity=".05"
				strokeWidth="64"
				strokeLinecap="round"
			/>
			<rect
				x="96"
				y="127"
				width="426"
				height="214"
				rx="22"
				fill="var(--card)"
				stroke="var(--border)"
			/>
			<rect
				x="126"
				y="157"
				width="366"
				height="104"
				rx="14"
				fill="var(--background)"
			/>
			<circle cx="151" cy="181" r="5" fill="var(--destructive)" opacity=".75" />
			<circle cx="169" cy="181" r="5" fill="var(--warning)" />
			<circle cx="187" cy="181" r="5" fill="var(--success)" />
			<path
				d="M143 220h114M278 220h72M143 238h82"
				stroke="var(--border)"
				strokeWidth="9"
				strokeLinecap="round"
			/>
			<path
				d="M375 194l15 15 28-34"
				fill="none"
				stroke="var(--primary)"
				strokeWidth="8"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<path d="M96 286h426" stroke="var(--border)" />
			<rect x="126" y="305" width="94" height="8" rx="4" fill="var(--border)" />
			<rect x="232" y="305" width="64" height="8" rx="4" fill="var(--border)" />
			<g transform="translate(412 270)">
				<circle cx="36" cy="22" r="15" fill="var(--foreground)" />
				<path
					d="M17 55c2-18 11-27 23-27 18 0 27 15 28 38l-4 49H17Z"
					fill="var(--primary)"
				/>
				<path
					d="m22 54-34 34M60 56l30 22"
					stroke="var(--primary)"
					strokeWidth="14"
					strokeLinecap="round"
				/>
				<path
					d="m-9 82 17 12M91 75l9-14"
					stroke="var(--foreground)"
					strokeWidth="7"
					strokeLinecap="round"
				/>
				<path
					d="M26 115 16 151M57 115l12 36"
					stroke="var(--foreground)"
					strokeWidth="11"
					strokeLinecap="round"
				/>
			</g>
			<g transform="translate(80 315)">
				<path d="m0 36 22-25 25 25Z" fill="var(--warning)" opacity=".8" />
				<rect
					x="8"
					y="22"
					width="31"
					height="6"
					rx="3"
					fill="var(--warning-foreground)"
					opacity=".55"
				/>
			</g>
			<path d="M64 376h492" stroke="var(--border)" strokeWidth="2" />
		</svg>
	);
}
