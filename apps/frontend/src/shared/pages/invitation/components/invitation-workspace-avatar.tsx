import { cn } from "cn";
import {
	Avatar,
	AvatarFallback,
	AvatarImage,
} from "@/shared/components/ui/avatar";
import { getInitials } from "@/shared/lib/get-initials";

interface InvitationWorkspaceAvatarProps {
	workspaceName: string;
	workspaceLogoUrl?: string | null;
	muted?: boolean;
}

export function InvitationWorkspaceAvatar({
	workspaceName,
	workspaceLogoUrl,
	muted = false,
}: InvitationWorkspaceAvatarProps) {
	return (
		<Avatar
			className={cn(
				"relative size-16 overflow-hidden border-4 border-surface-strong text-2xl sm:size-18 sm:text-3xl md:size-24",
				muted && "opacity-75 grayscale",
			)}
		>
			{workspaceLogoUrl && (
				<AvatarImage
					src={workspaceLogoUrl}
					alt={`Logo de ${workspaceName}`}
					className="object-cover"
				/>
			)}
			<AvatarFallback
				className={cn(
					"rounded-[inherit] font-display font-bold text-background",
					muted ? "bg-muted-foreground" : "bg-foreground",
				)}
			>
				{getInitials(workspaceName)}
			</AvatarFallback>
		</Avatar>
	);
}
