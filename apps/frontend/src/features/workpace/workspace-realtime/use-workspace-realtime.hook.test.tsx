/// <reference lib="dom" />
import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { currentUserQueryKey } from "@/features/user/get-current-user";
import type { Eden } from "@/shared/http/client";

const WORKSPACE_ID = "workspace-1";
const CURRENT_USER_ID = "user-internal-1";
const CLERK_USER_ID = "user_clerk_123";

const toastErrorMock = mock(() => "toast-id");
const toastInfoMock = mock(() => "toast-id");
const toastWarningMock = mock(() => "toast-id");

const navigateMock = mock(async () => undefined);
const router = {
	state: {
		location: { pathname: `/workspace/${WORKSPACE_ID}/orden/nueva` },
	},
	navigate: navigateMock,
};

const currentUser = {
	id: CURRENT_USER_ID,
	email: "tecnico@example.com",
	name: "Tecnico",
	lastName: null,
	pictureUrl: null,
};

const fakeEden = {
	v1: {
		users: {
			me: {
				get: async () => ({ data: currentUser, error: null }),
			},
		},
	},
} as unknown as Eden;

mock.module("sonner", () => ({
	toast: {
		error: toastErrorMock,
		info: toastInfoMock,
		warning: toastWarningMock,
	},
}));

mock.module("@tanstack/react-router", () => ({
	useRouteContext: () => ({ eden: fakeEden }),
	useRouter: () => router,
}));

mock.module("@clerk/react", () => ({
	useAuth: () => ({
		userId: CLERK_USER_ID,
		getToken: async () => "session-token",
	}),
}));

const { useWorkspaceRealtime } = await import("./use-workspace-realtime.hook");

class FakeWebSocket {
	static instances: FakeWebSocket[] = [];

	onopen: ((event: unknown) => void) | null = null;
	onmessage: ((event: { data: unknown }) => void) | null = null;
	onclose: ((event: { code: number; reason: string }) => void) | null = null;
	onerror: ((event: unknown) => void) | null = null;

	constructor(public readonly url: string) {
		FakeWebSocket.instances.push(this);
	}

	emitMessage(payload: unknown) {
		this.onmessage?.({ data: JSON.stringify(payload) });
	}

	close() {}
}

const OriginalWebSocket = globalThis.WebSocket;

function Harness() {
	useWorkspaceRealtime({ workspaceId: WORKSPACE_ID });
	return null;
}

function renderHook() {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false } },
	});

	queryClient.setQueryData(currentUserQueryKey, currentUser);

	return render(
		<QueryClientProvider client={queryClient}>
			<Harness />
		</QueryClientProvider>,
	);
}

async function emitRealtimeEvent(payload: unknown) {
	await waitFor(() => {
		expect(FakeWebSocket.instances.length).toBe(1);
	});

	act(() => {
		FakeWebSocket.instances[0]?.emitMessage(payload);
	});
}

beforeEach(() => {
	FakeWebSocket.instances = [];
	globalThis.WebSocket = FakeWebSocket as unknown as typeof WebSocket;
	toastErrorMock.mockClear();
	toastInfoMock.mockClear();
	toastWarningMock.mockClear();
	navigateMock.mockClear();
});

afterEach(() => {
	cleanup();
	globalThis.WebSocket = OriginalWebSocket;
});

describe("useWorkspaceRealtime", () => {
	test("detects role change of the current user using the backend id", async () => {
		renderHook();

		await emitRealtimeEvent({
			event: "MEMBER_ROLE_CHANGED",
			data: {
				userId: CURRENT_USER_ID,
				role: "viewer",
				actorUserId: "user-internal-2",
			},
		});

		expect(toastInfoMock).toHaveBeenCalledTimes(1);
		expect(toastWarningMock).toHaveBeenCalledTimes(1);
		expect(navigateMock).toHaveBeenCalledWith({
			to: "/workspace/$workspaceId",
			params: { workspaceId: WORKSPACE_ID },
			replace: true,
		});
	});

	test("ignores role changes of other members", async () => {
		renderHook();

		await emitRealtimeEvent({
			event: "MEMBER_ROLE_CHANGED",
			data: {
				userId: "user-internal-2",
				role: "admin",
				actorUserId: CURRENT_USER_ID,
			},
		});

		expect(toastInfoMock).not.toHaveBeenCalled();
		expect(toastWarningMock).not.toHaveBeenCalled();
		expect(navigateMock).not.toHaveBeenCalled();
	});

	test("revokes access when the current user is removed", async () => {
		renderHook();

		await emitRealtimeEvent({
			event: "MEMBER_REMOVED",
			data: {
				userId: CURRENT_USER_ID,
				actorUserId: "user-internal-2",
			},
		});

		await waitFor(() => {
			expect(toastErrorMock).toHaveBeenCalledTimes(1);
		});

		expect(navigateMock).toHaveBeenCalledWith({ to: "/", replace: true });
	});
});
