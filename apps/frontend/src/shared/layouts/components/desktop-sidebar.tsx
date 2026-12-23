import { Home, MoreHorizontal, Settings, UserCog2, Users2 } from "lucide-react";
import { WORKSPACE_ROLE_LABELS } from "@/features/workpace/common/workspace-role";
import { AccountMenu } from "@/shared/components/account-menu";
import { WorkspaceBrand } from "@/shared/components/workspace-brand";
import { WorkspaceSwitcher } from "@/shared/components/workspace-switcher";
import {
	useCurrentWorkspace,
	useWorkspacePermissions,
} from "../use-workspace.hook";
import { SidebarLink } from "./sidebar-link";

// -----------------------------------------------------------------------------
// Desktop sidebar
// -----------------------------------------------------------------------------

export function DesktopSidebar() {
	return (
		<aside className="hidden h-screen w-68 shrink-0 flex-col border-r border-sidebar-border bg-sidebar/50 px-5 py-6 text-sidebar-foreground lg:flex">
			<WorkspaceBrand />

			<WorkspaceSwitcher />

			<SidebarNavigation />

			<SidebarAccount />
		</aside>
	);
}

function SidebarNavigation() {
	const { canManageWorkspace } = useWorkspacePermissions();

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

			{canManageWorkspace && (
				<SidebarLink route="configuracion">
					<Settings className="size-4.5" />
					<span>Configuración</span>
				</SidebarLink>
			)}
		</nav>
	);
}

function SidebarAccount() {
	const { workspace } = useCurrentWorkspace();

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
