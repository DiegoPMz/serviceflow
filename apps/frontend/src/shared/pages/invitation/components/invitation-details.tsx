import { cn } from "cn";
import { UserCheck, Users } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/shared/components/ui/badge";
import { Separator } from "@/shared/components/ui/separator";

interface InvitationDetailsProps {
	workspaceName: string;
	roleLabel: string;
	roleHeading?: string;
	metaIcon: ReactNode;
	metaLabel: string;
	metaValue: ReactNode;
	muted?: boolean;
}

export function InvitationDetails({
	workspaceName,
	roleLabel,
	roleHeading = "Tu rol",
	metaIcon,
	metaLabel,
	metaValue,
	muted = false,
}: InvitationDetailsProps) {
	return (
		<dl
			className={cn(
				"space-y-3.5 rounded-2xl ring-1 ring-border/70 bg-muted/25 p-4 sm:space-y-4",
				muted && "opacity-75",
			)}
		>
			<div className="flex items-center justify-between gap-3 text-sm">
				<dt className="flex shrink-0 items-center gap-2 text-muted-foreground sm:gap-2.5">
					<Users className="size-4 shrink-0" />
					Workspace
				</dt>
				<dd
					title={workspaceName}
					className="min-w-0 truncate text-right font-semibold"
				>
					{workspaceName}
				</dd>
			</div>

			<div className="flex items-center justify-between gap-3 text-sm">
				<dt className="flex shrink-0 items-center gap-2 text-muted-foreground sm:gap-2.5">
					<UserCheck className="size-4 shrink-0" />
					{roleHeading}
				</dt>
				<dd className="min-w-0 text-right">
					<Badge
						variant="outline"
						className="rounded-md px-2.5 py-1 font-semibold"
					>
						{roleLabel}
					</Badge>
				</dd>
			</div>

			<Separator />

			<div className="flex items-center justify-between gap-3 text-sm">
				<dt className="flex shrink-0 items-center gap-2 text-muted-foreground sm:gap-2.5">
					{metaIcon}
					{metaLabel}
				</dt>
				<dd className="text-right text-xs font-semibold tabular-nums">
					{metaValue}
				</dd>
			</div>
		</dl>
	);
}
