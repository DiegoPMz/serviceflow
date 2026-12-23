import type { PropsWithChildren } from "react";
import { DesktopSidebar } from "./components/desktop-sidebar";
import { MobileBottomNavigation } from "./components/mobile-bottom-navigation";
import { WorkspaceHeader } from "./components/workspace-header";

export function WorkspaceShell({ children }: PropsWithChildren) {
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
