import { cn } from "cn";
import { ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { MinimalHeader } from "@/shared/components/minimal-header";
import { Card } from "@/shared/components/ui/card";

interface InvitationShellProps {
	eyebrow: ReactNode;
	avatar: ReactNode;
	children: ReactNode;
	aside: ReactNode;
	muted?: boolean;
	ariaLabel?: string;
	busy?: boolean;
	header?: ReactNode;
	footer?: ReactNode;
}

export function InvitationShell({
	eyebrow,
	avatar,
	children,
	aside,
	muted = false,
	ariaLabel,
	busy,
	header,
	footer,
}: InvitationShellProps) {
	return (
		<div className="min-h-dvh bg-background text-foreground">
			{header ?? <MinimalHeader />}

			<main className="grid min-h-[calc(100dvh-64px)] place-items-center md:px-4 md:py-6 md:pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:min-h-[calc(100dvh-72px)]">
				<Card
					role="region"
					aria-label={ariaLabel}
					aria-busy={busy}
					className="w-full h-fit ring-0 max-w-md animate-rise gap-0 overflow-hidden py-0 shadow-none rounded-none md:h-fit md:ring-1 md:rounded-xl md:max-w-3xl"
				>
					<header
						className={cn(
							"relative h-[14%] min-h-25 overflow-hidden px-5 pt-6 sm:h-32 sm:px-6 sm:pt-7 md:h-44 md:px-10 md:pt-10",
							muted
								? "border-b border-border bg-muted text-muted-foreground"
								: "bg-primary text-primary-foreground",
						)}
					>
						<div className="relative flex items-start justify-between gap-4">
							<div className="text-[11px] font-medium uppercase tracking-widest">
								{eyebrow}
							</div>
						</div>
					</header>

					<div className="-mt-9 px-5 sm:-mt-11 sm:px-6 md:-mt-12 md:px-10">
						{avatar}
					</div>

					<div className="px-5 pb-5 pt-4 sm:px-6 sm:pb-6 sm:pt-5 md:px-10 md:pb-8">
						<div className="space-y-5 md:grid md:grid-cols-2 md:items-start md:gap-12 md:space-y-0">
							<div className="space-y-3.5 md:space-y-4 md:pt-2">{children}</div>

							<div className="space-y-4 sm:space-y-5">{aside}</div>
						</div>
					</div>

					{footer ?? <InvitationFooter />}
				</Card>
			</main>
		</div>
	);
}

function InvitationFooter() {
	return (
		<div className="flex items-center justify-center gap-2 border-t border-border px-4 py-3.5 text-center text-[11px] leading-snug text-muted-foreground sm:py-4 md:bg-muted/40">
			<ShieldCheck className="size-4 shrink-0" />
			<span>Un espacio para colaborar, de forma segura.</span>
		</div>
	);
}
