import { WorkspaceBrand } from "@/shared/components/workspace-brand";
import { AccountMenu } from "./account-menu";
import { Skeleton } from "./ui/skeleton";
import { ThemeToggle } from "./ui/theme-toggle";

export function MinimalHeader() {
	return (
		<header className="w-full sticky top-0 z-20 mx-auto flex h-16 max-w-6xl items-center justify-between border-b border-border px-5 backdrop-blur-xl sm:h-18 sm:px-8 ">
			<WorkspaceBrand />
			<div className="flex items-center gap-3">
				<ThemeToggle />

				<div className="grid place-content-center">
					<AccountMenu />
				</div>
			</div>
		</header>
	);
}

export function MinimalHeaderSkeleton() {
	return (
		<header
			aria-hidden
			className="w-full sticky top-0 z-20 mx-auto flex h-16 max-w-6xl items-center justify-between border-b border-border px-5 backdrop-blur-xl sm:h-18 sm:px-8"
		>
			<div className="flex items-center gap-3 rounded-xl px-2">
				<Skeleton className="size-8 shrink-0 rounded-lg md:size-9" />
				<div className="hidden min-w-0 md:block">
					<Skeleton className="h-4 w-28" />
					<Skeleton className="mt-1.5 h-3 w-24" />
				</div>
			</div>

			<div className="flex items-center gap-3">
				<Skeleton className="size-8 rounded-md" />
				<Skeleton className="size-8 rounded-full" />
			</div>
		</header>
	);
}
