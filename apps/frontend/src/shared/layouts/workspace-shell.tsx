import { Link, useParams, useRouteContext } from "@tanstack/react-router";
import { cn } from "cn";
import {
	Home,
	MoreHorizontal,
	Settings,
	UserCog2,
	Users,
	Users2,
} from "lucide-react";
import type { PropsWithChildren } from "react";
import { WORKSPACE_ROLE_LABELS } from "@/features/workpace/common/workspace-role";
import { AccountMenu } from "../components/account-menu";
import { ThemeToggle } from "../components/ui/theme-toggle";
import { WorkspaceSwitcher } from "../components/workspace-switcher";
import { WorkspaceSwitcherMobile } from "../components/workspace-switcher-mobile";
import { AccountDrawer } from "./account-drawer";
import { MobileNavLink } from "./mobile-nav-link";
import { SidebarLink } from "./sidebar-link";
import { useWorkspaceContext, WorkspaceProvider } from "./workspace-context";

export function WorkspaceShell({ children }: PropsWithChildren) {
	const { eden } = useRouteContext({
		from: "/_authenticated/workspace/$workspaceId",
	});

	const { workspaceId } = useParams({
		from: "/_authenticated/workspace/$workspaceId",
	});

	return (
		<WorkspaceProvider eden={eden} workspaceId={workspaceId}>
			<WorkspaceShellFrame>{children}</WorkspaceShellFrame>
		</WorkspaceProvider>
	);
}

function WorkspaceShellFrame({ children }: PropsWithChildren) {
	return (
		<div className="relative h-screen overflow-hidden bg-background text-foreground antialiased">
			<div className="mx-auto flex h-full max-w-360">
				<DesktopSidebar />

				<div className="relative mb-18.25 min-w-0 flex-1 overflow-y-auto lg:mb-0">
					<WorkspaceHeader />

					{children}
				</div>
			</div>

			<MobileBottomNavigation />
		</div>
	);
}

// -----------------------------------------------------------------------------
// Desktop sidebar
// -----------------------------------------------------------------------------

function DesktopSidebar() {
	return (
		<aside className="hidden h-screen w-68 shrink-0 flex-col border-r border-sidebar-border bg-sidebar/50 px-5 py-6 text-sidebar-foreground lg:flex">
			<WorkspaceBrand />

			<WorkspaceSwitcher />

			<SidebarNavigation />

			<SidebarAccount />
		</aside>
	);
}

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

function SidebarNavigation() {
	return (
		<nav
			aria-label="Navegación principal"
			className="mt-8 flex flex-col gap-1.5"
		>
			<p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/75">
				Principal
			</p>

			<SidebarLink route="inicio">
				<Home className="size-4.5" />
				<span>Inicio</span>
			</SidebarLink>

			<SidebarLink route="clientes">
				<Users2 className="size-4.5" />
				<span>Clientes</span>
			</SidebarLink>

			<p className="mb-2 mt-7 px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/75">
				Administración
			</p>

			<SidebarLink route="equipo">
				<UserCog2 className="size-4.5" />
				<span>Equipo</span>
			</SidebarLink>

			<SidebarLink route="configuracion">
				<Settings className="size-4.5" />
				<span>Configuración</span>
			</SidebarLink>
		</nav>
	);
}

function SidebarAccount() {
	const { workspace } = useWorkspaceContext();

	return (
		<div className="mt-auto min-w-full">
			<AccountMenu className="w-full border-t-0 border-l-0 border-r-0 border-border/70">
				<div className="w-full flex items-center gap-2">
					<div className="min-w-0 flex-1 text-left">
						<p className="truncate text-sm font-semibold">
							<AccountMenu.UserName />
						</p>

						<p className="mt-0.5 truncate text-xs text-muted-foreground">
							{WORKSPACE_ROLE_LABELS[workspace.userRole]}
						</p>
					</div>

					<MoreHorizontal className="size-4 shrink-0 text-muted-foreground" />
				</div>
			</AccountMenu>
		</div>
	);
}

// -----------------------------------------------------------------------------
// Header
// -----------------------------------------------------------------------------

function WorkspaceHeader() {
	return (
		<header className="sticky top-0 z-20 flex h-14 items-center border-b border-border bg-background/80 px-4 gap-2 backdrop-blur-xl  lg:px-8 md:justify-between ">
			<MobileWorkspaceHeader />

			<div className="hidden shrink-0 items-center gap-1 lg:flex lg:w-full lg:justify-end">
				<ThemeToggle />
			</div>
		</header>
	);
}

function MobileWorkspaceHeader() {
	return (
		<div className="flex min-w-0 flex-1 items-center justify-between gap-2 lg:hidden">
			<WorkspaceBrand />
			<WorkspaceSwitcherMobile />
		</div>
	);
}

// -----------------------------------------------------------------------------
// Mobile navigation
// -----------------------------------------------------------------------------

function MobileBottomNavigation() {
	return (
		<nav
			aria-label="Navegación móvil"
			className={cn(
				"fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 gap-1",
				"border-t border-sidebar-border bg-sidebar px-3 pt-2",
				"pb-[calc(env(safe-area-inset-bottom)+0.5rem)]",
				"lg:hidden",
			)}
		>
			<MobileNavLink route="inicio">
				<Home className="size-5" />
				Inicio
			</MobileNavLink>

			<MobileNavLink route="clientes">
				<Users className="size-5" />
				Clientes
			</MobileNavLink>

			<AccountDrawer onSignOut={() => {}} />
		</nav>
	);
}
