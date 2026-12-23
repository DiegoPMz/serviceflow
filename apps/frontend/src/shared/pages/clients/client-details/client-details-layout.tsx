import type { PropsWithChildren } from "react";

export function ClientDetailsLayout({ children }: PropsWithChildren) {
	return <div className="min-w-0 space-y-4">{children}</div>;
}

export function ClientDetailsLayoutSkeleton({ children }: PropsWithChildren) {
	return (
		<div className="min-w-0 space-y-4" aria-busy="true">
			{children}
		</div>
	);
}
