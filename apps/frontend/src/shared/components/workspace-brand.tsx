import { Link } from "@tanstack/react-router";

export function WorkspaceBrand() {
	return (
		<Link
			to="/"
			className="flex items-center gap-3 rounded-xl px-2"
			aria-label="ServiceFlow - Inicio"
		>
			<div className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-card ring ring-border/70 md:size-9">
				<img
					src="/public/logo.v1.svg"
					alt="ServiceFlow logo"
					className="size-full object-cover"
				/>
			</div>

			<div className="min-w-0 hidden md:block">
				<p className="truncate text-base font-semibold leading-none tracking-tight">
					ServiceFlow
				</p>

				<p className="mt-1.5 truncate text-xs text-muted-foreground">
					Gestión de servicios
				</p>
			</div>
		</Link>
	);
}
