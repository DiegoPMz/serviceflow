import { cn } from "cn";
import type { ReactNode } from "react";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/shared/components/ui/card";
import { CopyButton } from "./copy-button";

export function DetailCard({
	title,
	description,
	children,
	copyText,
	className,
}: {
	title: string;
	description?: string;
	children: ReactNode;
	copyText?: string;
	className?: string;
}) {
	return (
		<Card
			className={cn(
				"animate-rise gap-0 border-border/70 bg-card p-4 shadow-none sm:p-5",
				className,
			)}
		>
			<CardHeader className="flex flex-row items-start justify-between gap-3 px-0 pb-4 sm:pb-5">
				<div className="min-w-0 space-y-1">
					<CardTitle>{title}</CardTitle>

					{description && (
						<CardDescription className="text-xs">{description}</CardDescription>
					)}
				</div>

				{copyText !== undefined && <CopyButton text={copyText} />}
			</CardHeader>

			<CardContent className="border-t border-border/70 px-0 pt-4 sm:grid-cols-2 sm:pt-5">
				{children}
			</CardContent>
		</Card>
	);
}
