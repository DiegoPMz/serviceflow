import { useParams, useRouterState } from "@tanstack/react-router";
import type { PropsWithChildren } from "react";
import { Skeleton } from "../components/ui/skeleton";

const WORKSPACE_ROOT_ID = "/_authenticated/workspace/$workspaceId";

function useIsWorkspaceHome() {
	const { workspaceId } = useParams({ from: WORKSPACE_ROOT_ID });
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});

	return (
		decodeURIComponent(pathname).replace(/\/+$/, "") ===
		`/workspace/${workspaceId}`
	);
}

export function WorkspaceShellSkeleton({ children }: PropsWithChildren) {
	const isWorkspaceHome = useIsWorkspaceHome();

	return (
		<div className="relative h-screen overflow-hidden bg-background text-foreground antialiased">
			<div className="mx-auto flex h-full max-w-360">
				{/* Desktop sidebar */}
				<aside className="hidden h-screen w-68 shrink-0 flex-col border-r border-sidebar-border bg-sidebar/50 px-5 py-6 text-sidebar-foreground lg:flex">
					{/* Branding */}
					<div className="flex items-center gap-3 rounded-xl px-2">
						<Skeleton className="size-8 shrink-0 rounded-lg md:size-9" />

						<div className="hidden min-w-0 space-y-1.5 md:block">
							<Skeleton className="h-4 w-24" />
							<Skeleton className="h-3 w-28" />
						</div>
					</div>

					{/* Workspace selector */}
					<div className="mt-8 flex w-full items-center gap-3 rounded-lg px-3 py-2.5">
						<Skeleton className="size-9 shrink-0 rounded-lg" />

						<div className="min-w-0 flex-1 space-y-1.5">
							<Skeleton className="h-2.5 w-16" />
							<Skeleton className="h-3.5 w-32 max-w-full" />
						</div>

						<Skeleton className="size-4 shrink-0 rounded-sm" />
					</div>

					{/* Main navigation */}
					<nav
						aria-label="Cargando navegación principal"
						className="mt-8 flex flex-col gap-1.5"
					>
						{/* Principal */}
						<div className="mb-2 px-3">
							<Skeleton className="h-2.5 w-14" />
						</div>

						{/* Inicio: active navigation item */}
						<div className="flex h-11 items-center gap-3 rounded-xl bg-card px-3 ring-1 ring-border dark:ring-2">
							<Skeleton className="size-4.5 shrink-0 rounded-sm" />
							<Skeleton className="h-3 w-12" />
						</div>

						{/* Clientes */}
						<div className="flex h-11 items-center gap-3 rounded-xl px-3">
							<Skeleton className="size-4.5 shrink-0 rounded-sm" />
							<Skeleton className="h-3 w-14" />
						</div>

						{/* Administración */}
						<div className="mb-2 mt-7 px-3">
							<Skeleton className="h-2.5 w-24" />
						</div>

						{/* Equipo */}
						<div className="flex h-11 items-center gap-3 rounded-xl px-3">
							<Skeleton className="size-4.5 shrink-0 rounded-sm" />
							<Skeleton className="h-3 w-12" />
						</div>

						{/* Configuración */}
						<div className="flex h-11 items-center gap-3 rounded-xl px-3">
							<Skeleton className="size-4.5 shrink-0 rounded-sm" />
							<Skeleton className="h-3 w-24" />
						</div>
					</nav>

					{/* Current user */}
					<div className="mt-auto min-w-full">
						<div className="flex w-full items-center gap-2 border-b border-border/70 p-2">
							<Skeleton className="size-8 shrink-0 rounded-full" />

							<div className="min-w-0 flex-1 space-y-1.5">
								<Skeleton className="h-3.5 w-28 max-w-full" />
								<Skeleton className="h-2.5 w-24 max-w-full" />
							</div>

							<Skeleton className="size-4 shrink-0 rounded-sm" />
						</div>
					</div>
				</aside>

				{/* Main content */}
				<div className="relative mb-18.25 min-w-0 flex-1 overflow-y-auto lg:mb-0">
					{/* Header */}
					<header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-border bg-background px-4 sm:h-18 md:justify-between lg:px-8">
						<div className="flex w-full items-center justify-between lg:w-fit">
							{isWorkspaceHome ? (
								/* Mobile brand */
								<div className="flex items-center gap-3 rounded-xl px-2 lg:hidden">
									<Skeleton className="size-8 shrink-0 rounded-lg md:size-9" />

									<div className="hidden min-w-0 space-y-1.5 md:block">
										<Skeleton className="h-4 w-24" />
										<Skeleton className="h-3 w-28" />
									</div>
								</div>
							) : (
								/* Back button */
								<Skeleton className="h-9 w-9 shrink-0 rounded-lg sm:w-28" />
							)}

							{/* Mobile workspace switcher */}
							<div className="flex items-center gap-3 rounded-lg px-2 py-2 lg:hidden">
								<Skeleton className="size-4 shrink-0 rounded-sm" />
								<Skeleton className="h-4 w-20" />
								<Skeleton className="size-6 shrink-0 rounded-md" />
							</div>
						</div>

						{/* Theme toggle */}
						<div className="hidden items-center gap-1 lg:flex lg:w-full lg:justify-end">
							<Skeleton className="size-9 shrink-0 rounded-lg" />
						</div>
					</header>

					{/* Page content */}
					{children}
				</div>
			</div>

			{/* Mobile bottom navigation */}
			<nav
				aria-label="Cargando navegación móvil"
				className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 gap-1 border-t border-border/70 bg-background px-2 pt-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] lg:hidden"
			>
				{/* Inicio: active navigation item */}
				<div className="flex min-h-14 w-full flex-col items-center justify-center gap-1 rounded-xl bg-card ring-1 ring-border dark:ring-2">
					<Skeleton className="size-5 rounded-sm" />
					<Skeleton className="h-2 w-7" />
				</div>

				{/* Clientes */}
				<div className="flex min-h-14 w-full flex-col items-center justify-center gap-1 rounded-xl">
					<Skeleton className="size-5 rounded-sm" />
					<Skeleton className="h-2 w-9" />
				</div>

				{/* Equipo */}
				<div className="flex min-h-14 w-full flex-col items-center justify-center gap-1 rounded-xl">
					<Skeleton className="size-5 rounded-sm" />
					<Skeleton className="h-2 w-8" />
				</div>

				{/* Más */}
				<div className="flex min-h-14 w-full flex-col items-center justify-center gap-1 rounded-xl">
					<Skeleton className="size-5 rounded-sm" />
					<Skeleton className="h-2 w-5" />
				</div>
			</nav>
		</div>
	);
}
