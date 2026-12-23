import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import type { PropsWithChildren } from "react";
import { buttonVariants } from "@/shared/components/ui/button";

type MobileNavRoute = "inicio" | "clientes" | "equipo" | "configuracion";

export function MobileNavLink({
	children,
	route,
}: PropsWithChildren<{
	route: MobileNavRoute;
}>) {
	const suffix = route === "inicio" ? "" : `/${route}`;

	return (
		<Link
			from="/workspace/$workspaceId"
			to={`/workspace/$workspaceId${suffix}`}
			activeOptions={{ exact: route === "inicio" }}
			activeProps={{
				className:
					"bg-card ring-1 dark:ring-2 ring-border font-semibold! text-foreground!",
			}}
			className={cn(
				buttonVariants({ size: "lg", variant: "ghost" }),
				"min-h-14 w-full flex-col items-center justify-center gap-1",
				"text-[11px] font-medium",
				"text-muted-foreground/70 hover:bg-card hover:ring-1 hover:ring-border hover:text-foreground",
			)}
		>
			{children}
		</Link>
	);
}
