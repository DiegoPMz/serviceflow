import { Link, useRouterState } from "@tanstack/react-router";
import { cn } from "cn";
import {
	ChevronRight,
	Home,
	LogOut,
	Menu,
	Settings,
	UserCog,
	Users,
} from "lucide-react";
import { useState } from "react";
import { WORKSPACE_ROLE_LABELS } from "@/features/workpace/common/workspace-role";
import { useProfile } from "@/hooks/user-profile.hook";
import {
	Avatar,
	AvatarFallback,
	AvatarImage,
} from "@/shared/components/ui/avatar";
import { Button, buttonVariants } from "@/shared/components/ui/button";
import {
	Drawer,
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerHeader,
	DrawerTitle,
	DrawerTrigger,
} from "@/shared/components/ui/drawer";
import { getInitials } from "@/shared/lib/get-initials";
import {
	useCurrentWorkspace,
	useWorkspacePermissions,
} from "../use-workspace.hook";
import { MobileNavLink } from "./mobile-nav-link";

export function MobileBottomNavigation() {
	const { userName, userAvatar, isLoading, isSigningOut, signOut } =
		useProfile();
	const { workspace } = useCurrentWorkspace();
	const { canManageWorkspace } = useWorkspacePermissions();

	return (
		<nav
			aria-label="Navegación móvil"
			className={cn(
				"fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 gap-1",
				"border-t border-border/70 bg-background px-2 pt-2",
				"pb-[calc(env(safe-area-inset-bottom)+0.5rem)]",
				"lg:hidden",
			)}
		>
			<MobileNavLink route="inicio">
				<Home className="size-5" />
				<span>Inicio</span>
			</MobileNavLink>

			<MobileNavLink route="clientes">
				<Users className="size-5" />
				<span>Clientes</span>
			</MobileNavLink>

			<MobileNavLink route="equipo">
				<UserCog className="size-5" />
				<span>Equipo</span>
			</MobileNavLink>

			<MoreMenuDrawer
				user={{
					name: isLoading ? "Cargando..." : userName,
					avatarUrl: userAvatar,
					initials: isLoading ? "…" : getInitials(userName),
					roleLabel: WORKSPACE_ROLE_LABELS[workspace.userRole],
				}}
				isLoading={isLoading}
				isSigningOut={isSigningOut}
				canAccessSettings={canManageWorkspace}
				onSignOut={signOut}
			/>
		</nav>
	);
}

interface MoreMenuDrawerProps {
	user: {
		name: string;
		avatarUrl?: string;
		initials: string;
		roleLabel: string;
	};
	isLoading?: boolean;
	isSigningOut?: boolean;
	canAccessSettings: boolean;
	onSignOut: () => void;
}

export function MoreMenuDrawer({
	user,
	isLoading = false,
	isSigningOut = false,
	canAccessSettings,
	onSignOut,
}: MoreMenuDrawerProps) {
	const [isOpen, setIsOpen] = useState(false);
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});

	const isSettingsRoute = pathname.includes("/configuracion");
	const isHighlighted = isOpen || (canAccessSettings && isSettingsRoute);

	const closeDrawer = () => setIsOpen(false);

	const rowClassName = cn(
		buttonVariants({ size: "lg", variant: "ghost" }),
		"h-12 w-full justify-start gap-3 rounded-xl px-3 font-medium",
	);

	return (
		<Drawer open={isOpen} onOpenChange={setIsOpen} swipeDirection="down">
			<DrawerTrigger
				render={
					<button
						type="button"
						aria-label="Abrir más opciones"
						aria-expanded={isOpen}
						aria-current={
							canAccessSettings && isSettingsRoute ? "page" : undefined
						}
						className={cn(
							buttonVariants({ size: "lg", variant: "ghost" }),
							"min-h-14 w-full flex-col items-center justify-center gap-1",
							"text-[11px] font-medium",
							"text-muted-foreground/70 hover:bg-card hover:text-foreground hover:ring-1 hover:ring-border",
							isHighlighted &&
								"bg-card font-semibold! text-foreground! ring-1 ring-border dark:ring-2",
						)}
					/>
				}
			>
				<Menu className="size-5" />
				<span>Más</span>
			</DrawerTrigger>

			<DrawerContent className="max-h-[85dvh] border-border text-foreground">
				<DrawerHeader className="border-b border-border/70 px-5 pb-4 pt-3 text-left">
					<div className="flex items-center gap-3">
						<Avatar
							className={cn(
								"size-11",
								!user.avatarUrl && "border border-border bg-muted",
							)}
						>
							<AvatarImage src={user.avatarUrl} alt={user.name} />
							<AvatarFallback className="text-sm font-semibold text-muted-foreground">
								{user.initials}
							</AvatarFallback>
						</Avatar>

						<div className="min-w-0">
							<DrawerTitle className="text-base truncate font-semibold tracking-tight -ml-3.75">
								{user.name}
							</DrawerTitle>
							<DrawerDescription className="text-sm text-muted-foreground">
								{user.roleLabel}
							</DrawerDescription>
						</div>
					</div>
				</DrawerHeader>

				<div className="overflow-y-auto px-3 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-4">
					{canAccessSettings && (
						<>
							<p className="mb-2 px-3 text-[11px] font-semibold tracking-widest text-muted-foreground">
								Configuración
							</p>

							<Link
								to="/workspace/$workspaceId/configuracion"
								from="/workspace/$workspaceId"
								activeOptions={{ exact: true }}
								className={cn(
									buttonVariants({ size: "lg", variant: "ghost" }),
									"h-12 w-full justify-start gap-3 rounded-xl px-3",
									"text-sm font-medium",
									"text-muted-foreground/70 hover:bg-card hover:text-foreground hover:ring-1 hover:ring-border",
								)}
								activeProps={{
									className:
										"bg-card font-semibold! text-foreground! ring-1 ring-border dark:ring-2",
								}}
								onClick={closeDrawer}
							>
								<Settings className="size-4" />
								<span className="flex-1">Configuración</span>
								<ChevronRight className="size-4 text-muted-foreground" />
							</Link>

							<div className="my-4 border-t border-border" />
						</>
					)}

					<p className="mb-2 px-3 text-[11px] font-semibold tracking-widest text-muted-foreground">
						Cuenta
					</p>

					<DrawerClose
						render={
							<Button
								type="button"
								variant="ghost"
								disabled={isLoading || isSigningOut}
								className={cn(
									rowClassName,
									"text-destructive hover:bg-destructive/10 hover:text-destructive",
								)}
							/>
						}
						onClick={onSignOut}
					>
						<span className="grid size-8 shrink-0 place-items-center rounded-lg bg-destructive/10">
							<LogOut className="size-4" />
						</span>
						<span>{isSigningOut ? "Cerrando sesión..." : "Cerrar sesión"}</span>
					</DrawerClose>

					<p className="pt-4 text-center text-[11px] text-muted-foreground">
						ServiceFlow
					</p>
				</div>
			</DrawerContent>
		</Drawer>
	);
}
