import { ContactRound, type LucideIcon } from "lucide-react";
import { IconContainer } from "@/shared/components/icon-container";

export function ClientDetailEmptyState({
	title,
	description,
	icon: Icon = ContactRound,
}: {
	title: string;
	description: string;
	icon?: LucideIcon;
}) {
	return (
		<div className="animate-rise grid min-h-32 place-items-center text-center">
			<div>
				<div className="flex justify-center">
					<IconContainer icon={Icon} />
				</div>

				<p className="mt-2 text-sm font-medium">{title}</p>

				<p className="mx-auto mt-1 max-w-xs text-xs text-muted-foreground">
					{description}
				</p>
			</div>
		</div>
	);
}
