import { Link } from "@tanstack/react-router";
import { Check, ChevronDown, Loader2, Plus, RefreshCw } from "lucide-react";
import { useWorkspaceSwitcher } from "../layouts/use-workspace.hook";
import { getInitials } from "../lib/get-initials";
import { Button } from "./ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Skeleton } from "./ui/skeleton";

export function WorkspaceSwitcher() {
	const { workspace, workspaceList, switchWorkspace } = useWorkspaceSwitcher();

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

	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={
					<Button
						variant="secondary"
						className="mt-8 h-auto w-full justify-start gap-3 px-3 py-2.5 text-left border-border/70 "
					>
						<div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-card ring ring-border/70">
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

						<span className="min-w-0 flex-1">
							<span className="block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
								Workspace
							</span>

							<span className="mt-0.5 block truncate text-sm font-semibold">
								{workspace.name}
							</span>
						</span>

						<ChevronDown className="size-4 shrink-0 text-muted-foreground" />
					</Button>
				}
			/>

			<DropdownMenuContent align="center" side="bottom" className="min-w-64">
				<DropdownMenuGroup>
					<DropdownMenuLabel className="text-xs text-muted-foreground">
						Tus workspaces
					</DropdownMenuLabel>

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
						<p className="px-1.5 py-3 text-center text-xs text-muted-foreground">
							No tienes otros workspaces.
						</p>
					)}

					{!isPending && !isError && items.length > 0 && (
						<div className="max-h-60 overflow-y-auto overscroll-contain">
							{items.map((item) => {
								const isActive = item.id === workspace.id;

								return (
									<DropdownMenuItem
										key={item.id}
										onClick={() => switchWorkspace(item.id)}
										className="flex cursor-pointer items-center gap-3 py-2.5"
									>
										<div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-card ring ring-border/70">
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

											<span className="mt-0.5 block text-xs text-muted-foreground">
												{item.totalUsers} miembros · {item.totalClientes}{" "}
												clientes
											</span>
										</span>

										{isActive && (
											<Check className="size-4 shrink-0 text-foreground" />
										)}
									</DropdownMenuItem>
								);
							})}
						</div>
					)}
				</DropdownMenuGroup>

				{!isError && hasNextPage && (
					<div className="px-2 py-1">
						<Button
							variant="ghost"
							size="sm"
							disabled={isFetchingNextPage}
							onClick={loadMore}
							className="h-8 w-full justify-center gap-2 text-xs text-muted-foreground"
						>
							{isFetchingNextPage ? (
								<>
									<Loader2 className="size-3.5 animate-spin" />
									Cargando...
								</>
							) : isFetchNextPageError ? (
								<>
									<RefreshCw className="size-3.5" />
									Reintentar carga
								</>
							) : (
								"Cargar más"
							)}
						</Button>
					</div>
				)}

				<DropdownMenuSeparator />

				<DropdownMenuItem
					render={<Link to="/workspace/crear" />}
					className="cursor-pointer gap-2 text-muted-foreground"
				>
					<Plus className="size-4" />
					Crear workspace
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

function WorkspaceListSkeleton() {
	return (
		<div className="space-y-1 px-1.5 py-1">
			{Array.from({ length: 3 }).map((_, index) => (
				<div
					// biome-ignore lint/suspicious/noArrayIndexKey: skeleton estático
					key={index}
					className="flex items-center gap-3 py-2.5"
				>
					<Skeleton className="size-9 shrink-0 rounded-lg" />

					<div className="min-w-0 flex-1 space-y-1.5">
						<Skeleton className="h-3 w-28" />
						<Skeleton className="h-2.5 w-36" />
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
		<div className="px-2 py-3 text-center">
			<p className="text-xs text-muted-foreground">
				No pudimos cargar tus workspaces.
			</p>

			{error?.message && (
				<p className="mt-1 text-[11px] text-muted-foreground/80">
					{error.message}
				</p>
			)}

			<Button
				variant="ghost"
				size="sm"
				onClick={onRetry}
				className="mt-2 gap-2 text-xs"
			>
				<RefreshCw className="size-3.5" />
				Reintentar
			</Button>
		</div>
	);
}
