/** biome-ignore-all lint/suspicious/noArrayIndexKey: <skeleton> */
import { Card, CardContent, CardHeader } from "@/shared/components/ui/card";
import { Skeleton } from "@/shared/components/ui/skeleton";

type ClientContactsSectionSkeletonProps = {
	count?: number;
};

export function ClientContactsSectionSkeleton({
	count = 2,
}: ClientContactsSectionSkeletonProps) {
	return (
		<Card
			className="animate-rise min-w-0 gap-0 border-border/70 bg-card p-4 shadow-none sm:p-5"
			aria-busy="true"
			aria-label="Cargando contactos"
		>
			{/* Header */}
			<CardHeader className="flex flex-row items-center justify-between gap-3 px-0 pb-4 sm:pb-5">
				<div className="min-w-0 space-y-2">
					<Skeleton className="h-4 w-32" />
					<Skeleton className="h-3 w-48 max-w-full" />
				</div>

				<Skeleton className="h-8 w-24 shrink-0 rounded-md" />
			</CardHeader>

			{/* Search */}
			<div className="relative mb-4">
				<Skeleton className="h-9 w-full rounded-md" />
			</div>

			{/* Contact list */}
			<CardContent className="min-w-0 px-0">
				<ul>
					{Array.from({ length: count }, (_, index) => (
						<li
							key={index}
							className="border-b border-border/70 last:border-b-0"
						>
							<div className="flex min-w-0 items-center gap-3 py-3">
								<div className="min-w-0 flex-1 space-y-2">
									<Skeleton className="h-4 w-36 max-w-full" />
									<Skeleton className="h-3 w-56 max-w-full" />
								</div>

								<Skeleton className="size-8 shrink-0 rounded-md" />
							</div>
						</li>
					))}
				</ul>
			</CardContent>
		</Card>
	);
}
