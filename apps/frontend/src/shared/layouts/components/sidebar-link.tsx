import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import type { PropsWithChildren } from "react";
import { buttonVariants } from "@/shared/components/ui/button";

export function SidebarLink({
	children,
	route,
}: PropsWithChildren<{
	route: "inicio" | "clientes" | "equipo" | "configuracion";
}>) {
	const suffix = route === "inicio" ? "" : `/${route}`;

	return (
		<Link
			from="/workspace/$workspaceId"
			to={`/workspace/$workspaceId${suffix}`}
			activeOptions={{ exact: route === "inicio" }}
			className={cn(
				buttonVariants({ size: "lg", variant: "ghost" }),
				"h-11 w-full justify-start gap-3 rounded-xl px-3 font-medium text-muted-foreground/70 transition-colors hover:bg-card hover:ring-1 hover:ring-border hover:text-foreground",
			)}
			activeProps={{
				className:
					"bg-card font-semibold ring-1 dark:ring-2 ring-border text-foreground!",
			}}
		>
			{children}
		</Link>
	);
}
