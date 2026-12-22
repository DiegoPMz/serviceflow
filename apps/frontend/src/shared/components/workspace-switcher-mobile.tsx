import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import { Check, ChevronDown, Loader2, Plus, RefreshCw } from "lucide-react";
import { useState } from "react";
import { useWorkspaceSwitcher } from "../layouts/use-workspace.hook";
import { getInitials } from "../lib/get-initials";
import { Button, buttonVariants } from "./ui/button";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetFooter,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "./ui/sheet";
import { Skeleton } from "./ui/skeleton";

export function WorkspaceSwitcherMobile() {
	const { workspace, workspaceList, switchWorkspace } = useWorkspaceSwitcher();
	const [open, setOpen] = useState(false);

	const {
		items,
		isPending,
		isError,
		error,
		refetch,
		hasNextPage,
		isFetchingNextPage,
		isFetchNextPageError,
		loadMore,
	} = workspaceList;

	const handleWorkspaceChange = (workspaceId: string) => {
		switchWorkspace(workspaceId);
		setOpen(false);
	};

	return (
		<Sheet open={open} onOpenChange={setOpen}>
			<SheetTrigger
				render={
					<Button
						variant="ghost"
						className="flex h-auto w-fit justify-start gap-3 rounded-xl px-3 py-2.5 text-left"
					>
						<ChevronDown className="size-4 shrink-0 text-muted-foreground" />

						<span className="min-w-0 flex-1">
							<span className="mt-0.5 block truncate text-sm font-semibold">
								{workspace.name}
							</span>
						</span>

						<div className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-card ring ring-border/70">
							{workspace.logoUrl ? (
								<img
									src={workspace.logoUrl}
									alt={workspace.name}
									className="size-full object-cover"
								/>
							) : (
								<span className="text-xs font-semibold text-muted-foreground">
									{getInitials(workspace.name)}
								</span>
							)}
						</div>
					</Button>
				}
			/>

			<SheetContent
				side="top"
				showCloseButton={false}
				className="flex h-[85dvh] max-h-[85dvh] flex-col overflow-hidden"
			>
				<SheetHeader className="text-left border-b border-border/70">
					<SheetTitle>Cambiar workspace</SheetTitle>
					<SheetDescription>
						Selecciona el workspace en el que deseas trabajar.
					</SheetDescription>
				</SheetHeader>

				<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
					{isPending && <WorkspaceListSkeleton />}

					{!isPending && isError && (
						<WorkspaceListError
							error={error}
							onRetry={() => {
								void refetch();
							}}
						/>
					)}

					{!isPending && !isError && items.length === 0 && (
						<p className="px-3 py-8 text-center text-sm text-muted-foreground">
							No tienes otros workspaces.
						</p>
					)}

					{!isPending && !isError && items.length > 0 && (
						<div className="space-y-1">
							{items.map((item) => {
								const isActive = item.id === workspace.id;

								return (
									<Button
										key={item.id}
										variant="ghost"
										onClick={() => handleWorkspaceChange(item.id)}
										className={cn(
											"flex h-auto w-full items-center justify-start gap-3 rounded-lg px-3 py-3 text-left",
											"transition-colors",
											isActive
												? "bg-accent/60 ring-1 ring-inset ring-border/70"
												: "hover:bg-accent/50",
										)}
									>
										<div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-card ring ring-border/70">
											{item.logo ? (
												<img
													src={item.logo}
													alt={item.name}
													className="size-full object-cover"
												/>
											) : (
												<span className="text-xs font-semibold text-muted-foreground">
													{getInitials(item.name)}
												</span>
											)}
										</div>

										<span className="min-w-0 flex-1">
											<span className="block truncate text-sm font-medium">
												{item.name}
											</span>

											<span className="mt-1 block text-xs text-muted-foreground">
												{item.totalUsers} miembros · {item.totalClientes}{" "}
												clientes
											</span>
										</span>

										{isActive && (
											<Check className="size-4 shrink-0 text-foreground" />
										)}
									</Button>
								);
							})}
						</div>
					)}

					{!isError && hasNextPage && (
						<Button
							variant="ghost"
							size="lg"
							disabled={isFetchingNextPage}
							onClick={loadMore}
							className="mt-2 w-full"
						>
							{isFetchingNextPage ? (
								<>
									<Loader2 className="size-4 animate-spin" />
									Cargando...
								</>
							) : isFetchNextPageError ? (
								<>
									<RefreshCw className="size-4" />
									Reintentar carga
								</>
							) : (
								<>
									<ChevronDown className="size-4" />
									Cargar más workspaces
								</>
							)}
						</Button>
					)}
				</div>

				<SheetFooter className="border-t border-border/70">
					<Link
						to="/workspace/crear"
						className={buttonVariants({
							variant: "secondary",
							className: "w-full justify-center gap-2",
						})}
					>
						<Plus className="size-4" />
						Crear workspace
					</Link>
				</SheetFooter>
			</SheetContent>
		</Sheet>
	);
}

function WorkspaceListSkeleton() {
	return (
		<div className="space-y-1 px-3 py-1">
			{Array.from({ length: 3 }).map((_, index) => (
				<div
					// biome-ignore lint/suspicious/noArrayIndexKey: skeleton estático
					key={index}
					className="flex items-center gap-3 py-3"
				>
					<Skeleton className="size-11 shrink-0 rounded-lg" />

					<div className="min-w-0 flex-1 space-y-1.5">
						<Skeleton className="h-3 w-32" />
						<Skeleton className="h-2.5 w-40" />
					</div>
				</div>
			))}
		</div>
	);
}

function WorkspaceListError({
	error,
	onRetry,
}: {
	error: Error | null;
	onRetry: () => void;
}) {
	return (
		<div className="px-6 py-8 text-center">
			<p className="text-sm text-muted-foreground">
				No pudimos cargar tus workspaces.
			</p>

			{error?.message && (
				<p className="mt-1 text-xs text-muted-foreground/80">{error.message}</p>
			)}

			<Button
				variant="ghost"
				size="lg"
				onClick={onRetry}
				className="mt-3 gap-2"
			>
				<RefreshCw className="size-4" />
				Reintentar
			</Button>
		</div>
	);
}
