export function AppLoadingPage() {
	return (
		<div className="flex min-h-svh flex-col bg-background">
			<header className="flex h-14 items-center border-b px-4">
				<div className="h-5 w-28 animate-pulse rounded bg-muted" />
			</header>

			<main className="flex flex-1 items-center justify-center">
				<div className="flex items-center gap-3">
					<div className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
					<span className="text-sm text-muted-foreground">Cargando...</span>
				</div>
			</main>
		</div>
	);
}
