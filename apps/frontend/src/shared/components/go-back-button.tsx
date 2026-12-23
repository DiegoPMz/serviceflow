import {
	type LinkOptions,
	type NavigateOptions,
	type RegisteredRouter,
	useNavigate,
	useRouter,
} from "@tanstack/react-router";
import { cn } from "cn";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { historyTracker } from "@/router/historyTracker";
import { Button } from "./ui/button";

type FallbackPath = Extract<
	NonNullable<LinkOptions<RegisteredRouter>["to"]>,
	`/${string}`
>;

type GoBackButtonProps<
	TRouter extends RegisteredRouter = RegisteredRouter,
	TTo extends FallbackPath = FallbackPath,
> = {
	fallbackTo: TTo;
	fallbackSearch?: NavigateOptions<TRouter, string, TTo>["search"];
	fallbackParams?: NavigateOptions<TRouter, string, TTo>["params"];
	className?: string;
};

export function GoBackButton<
	TRouter extends RegisteredRouter = RegisteredRouter,
	TTo extends FallbackPath = FallbackPath,
>(props: GoBackButtonProps<TRouter, TTo>): ReactNode;
export function GoBackButton({
	fallbackTo,
	fallbackSearch,
	fallbackParams,
	className,
}: GoBackButtonProps): ReactNode {
	const navigate = useNavigate();
	const router = useRouter();

	const handleGoBack = async () => {
		const currentHref = router.state.location.href;
		const previousHref = historyTracker.popPrevious(currentHref);

		try {
			if (previousHref) {
				await navigate({ href: previousHref });
				return;
			}

			await navigate({
				to: fallbackTo,
				params: fallbackParams,
				search: fallbackSearch,
			});
		} finally {
			historyTracker.clearPendingBack();
		}
	};

	return (
		<Button
			type="button"
			variant={"secondary"}
			size={"lg"}
			aria-label="Regresar"
			className={cn(className)}
			onClick={() => {
				void handleGoBack();
			}}
		>
			<ArrowLeft aria-hidden="true" />
			<span className="hidden sm:inline">Regresar</span>
		</Button>
	);
}
