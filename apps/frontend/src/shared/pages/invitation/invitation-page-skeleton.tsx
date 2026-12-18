import { MinimalHeaderSkeleton } from "@/shared/components/minimal-header";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { InvitationShell } from "./components/invitation-shell";

export function InvitationPageSkeleton() {
	return (
		<InvitationShell
			busy
			ariaLabel="Cargando invitación"
			header={<MinimalHeaderSkeleton />}
			eyebrow={<Skeleton className="h-3 w-28 bg-primary-foreground/25" />}
			avatar={
				<Skeleton className="size-16 shrink-0 rounded-full border-4 border-surface-strong sm:size-18 md:size-24" />
			}
			aside={
				<>
					<div
						aria-hidden
						className="space-y-3.5 rounded-2xl ring-1 ring-border/70 bg-muted/25 p-4 sm:space-y-4"
					>
						<div className="flex items-center justify-between gap-3">
							<Skeleton className="h-4 w-24" />
							<Skeleton className="h-4 w-20" />
						</div>

						<div className="flex items-center justify-between gap-3">
							<Skeleton className="h-4 w-16" />
							<Skeleton className="h-6 w-24 rounded-md" />
						</div>

						<Skeleton className="h-px w-full rounded-none" />

						<div className="flex items-center justify-between gap-3">
							<Skeleton className="h-4 w-20" />
							<Skeleton className="h-4 w-16" />
						</div>
					</div>

					<div aria-hidden className="space-y-3">
						<div className="space-y-2">
							<Skeleton className="h-11 w-full rounded-lg" />
							<Skeleton className="h-10 w-full rounded-lg" />
						</div>

						<Skeleton className="mx-auto h-3 w-4/5" />
					</div>
				</>
			}
			footer={
				<div
					aria-hidden
					className="flex items-center justify-center gap-2 border-t border-border px-4 py-3.5 text-center sm:py-4 md:bg-muted/40"
				>
					<Skeleton className="size-4 shrink-0 rounded-full" />
					<Skeleton className="h-3 w-52 max-w-full" />
				</div>
			}
		>
			<Skeleton aria-hidden className="h-5 w-32 rounded-full" />

			<div aria-hidden>
				<div className="space-y-2">
					<Skeleton className="h-7 w-11/12 sm:h-9 md:h-10" />
					<Skeleton className="h-7 w-2/3 sm:h-9 md:h-10" />
				</div>

				<div className="mt-3 space-y-2">
					<Skeleton className="h-4 w-full" />
					<Skeleton className="h-4 w-4/5" />
				</div>
			</div>
		</InvitationShell>
	);
}
