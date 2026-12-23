/** biome-ignore-all lint/style/noNonNullAssertion: <> */
import { useAuth } from "@clerk/react";
import {
	MutationCache,
	QueryCache,
	QueryClient,
	QueryClientProvider,
} from "@tanstack/react-query";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { useEffect, useMemo, useRef } from "react";
import { historyTracker } from "./router/historyTracker";
import { routeTree } from "./routeTree.gen";
import { Toaster } from "./shared/components/ui/sonner";
import { createEden } from "./shared/http/client";
import { handleGlobalApiError } from "./shared/lib/handle-global-api-error";
import { AppErrorPage } from "./shared/pages/app/app-error-page";
import { AppLoadingPage } from "./shared/pages/app/app-loading-page";

const router = createRouter({
	routeTree,
	context: {
		auth: undefined!,
		eden: undefined!,
		queryClient: undefined!,
	},
	defaultErrorComponent: AppErrorPage,
	defaultOnCatch: (error, errorInfo) => {
		if (import.meta.env.DEV) {
			console.error("Unhandled application error", {
				error,
				componentStack: errorInfo.componentStack,
			});
		}
	},
});

router.subscribe(
	"onBeforeNavigate",
	({ fromLocation, toLocation, pathChanged }) => {
		historyTracker.handleBeforeNavigate({
			fromHref: fromLocation?.href,
			toHref: toLocation.href,
			pathChanged,
		});
	},
);

router.subscribe("onResolved", ({ toLocation }) => {
	historyTracker.confirmNavigation(toLocation.href);
});

declare module "@tanstack/react-router" {
	interface Register {
		router: typeof router;
	}
}

const queryClient = new QueryClient({
	queryCache: new QueryCache({
		onError: (error) => {
			void handleGlobalApiError(error, { queryClient, router });
		},
	}),
	mutationCache: new MutationCache({
		onError: (error) => {
			void handleGlobalApiError(error, { queryClient, router });
		},
	}),
});

export function App() {
	const auth = useAuth();

	const getTokenRef = useRef(auth.getToken);

	useEffect(() => {
		getTokenRef.current = auth.getToken;
	});

	const previousUserId = useRef(auth.userId);

	useEffect(() => {
		if (previousUserId.current && previousUserId.current !== auth.userId) {
			queryClient.clear();
		}

		previousUserId.current = auth.userId;
	}, [auth.userId]);

	const eden = useMemo(() => {
		if (!auth.isLoaded) return null;

		return createEden({
			getToken: async () => getTokenRef.current(),
		});
	}, [auth.isLoaded]);

	if (!auth.isLoaded) {
		return <AppLoadingPage />;
	}

	return (
		<QueryClientProvider client={queryClient}>
			<RouterProvider
				router={router}
				context={{
					auth: auth,
					eden: eden!,
					queryClient,
				}}
			/>
			<Toaster duration={8000} position="top-right" />
		</QueryClientProvider>
	);
}

export default App;
