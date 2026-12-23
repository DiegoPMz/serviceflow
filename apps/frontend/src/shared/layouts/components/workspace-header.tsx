import { useMatches, useParams } from "@tanstack/react-router";
import { GoBackButton } from "@/shared/components/go-back-button";
import { ThemeToggle } from "@/shared/components/ui/theme-toggle";
import { WorkspaceBrand } from "@/shared/components/workspace-brand";
import { WorkspaceSwitcherMobile } from "@/shared/components/workspace-switcher-mobile";

const WORKSPACE_ROOT_ID = "/_authenticated/workspace/$workspaceId";
const WORKSPACE_HOME_ROUTE_ID = "/_authenticated/workspace/$workspaceId/";

export function WorkspaceHeader() {
	const matches = useMatches();
	const { workspaceId } = useParams({ from: WORKSPACE_ROOT_ID });
	const current = matches[matches.length - 1];
	const isWorkspaceHome = current?.routeId === WORKSPACE_HOME_ROUTE_ID;

	return (
		<header className="sticky top-0 z-20 flex h-16 items-center border-b border-border bg-background px-4 gap-2 sm:h-18 lg:px-8 md:justify-between">
			<div className="flex w-full items-center justify-between lg:w-fit">
				{isWorkspaceHome ? (
					<div className="lg:hidden">
						<WorkspaceBrand />
					</div>
				) : (
					<GoBackButton
						fallbackTo="/workspace/$workspaceId"
						fallbackParams={{ workspaceId }}
					/>
				)}

				<div className="lg:hidden">
					<WorkspaceSwitcherMobile />
				</div>
			</div>

			<div className="hidden items-center gap-1 lg:flex lg:w-full lg:justify-end">
				<ThemeToggle />
			</div>
		</header>
	);
}
