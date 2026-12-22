import { describe, expect, test } from "bun:test";
import {
	createWorkspaceRealtimeClient,
	MEMBER_REMOVED_CLOSE_CODE,
	type WorkspaceRealtimeClientOptions,
	type WorkspaceRealtimeSocket,
} from "./workspace-realtime.client";
import type { WorkspaceRealtimeMessage } from "./workspace-realtime.events";

class FakeSocket implements WorkspaceRealtimeSocket {
	onopen: ((event: unknown) => void) | null = null;
	onmessage: ((event: { data: unknown }) => void) | null = null;
	onclose: ((event: { code: number; reason: string }) => void) | null = null;
	onerror: ((event: unknown) => void) | null = null;
	closed: Array<{ code?: number; reason?: string }> = [];

	constructor(readonly url: string) {}

	close(code?: number, reason?: string) {
		this.closed.push({ code, reason });
	}

	emitOpen() {
		this.onopen?.({});
	}

	emitMessage(data: unknown) {
		this.onmessage?.({ data });
	}

	emitClose(code = 1000, reason = "") {
		this.onclose?.({ code, reason });
	}
}

function sleep(ms: number) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitFor(condition: () => boolean, timeoutMs = 500) {
	const startedAt = Date.now();

	while (!condition()) {
		if (Date.now() - startedAt > timeoutMs) {
			throw new Error("Timed out waiting for condition");
		}

		await sleep(1);
	}
}

function setup(options: Partial<WorkspaceRealtimeClientOptions> = {}) {
	const sockets: FakeSocket[] = [];
	const messages: WorkspaceRealtimeMessage[] = [];
	let forcedCloseCalls = 0;
	let tokenCalls = 0;

	const client = createWorkspaceRealtimeClient({
		apiUrl: "http://localhost:3000",
		workspaceId: "workspace-1",
		getToken: async () => {
			tokenCalls += 1;
			return `token-${tokenCalls}`;
		},
		onMessage: (message) => messages.push(message),
		onForcedClose: () => {
			forcedCloseCalls += 1;
		},
		webSocketFactory: (url) => {
			const socket = new FakeSocket(url);
			sockets.push(socket);
			return socket;
		},
		reconnectBaseDelayMs: 5,
		reconnectMaxDelayMs: 10,
		...options,
	});

	return {
		client,
		sockets,
		messages,
		getForcedCloseCalls: () => forcedCloseCalls,
		getTokenCalls: () => tokenCalls,
	};
}

describe("createWorkspaceRealtimeClient", () => {
	test("connects with token in query string and forwards valid messages", async () => {
		const { client, sockets, messages } = setup();

		client.connect();
		await waitFor(() => sockets.length === 1);

		const socket = sockets[0];
		expect(socket?.url).toBe(
			"ws://localhost:3000/v1/realtime/workspaces/workspace-1?token=token-1",
		);

		socket?.emitOpen();
		socket?.emitMessage(
			JSON.stringify({
				event: "MEMBER_ROLE_CHANGED",
				data: {
					userId: "user-1",
					role: "viewer",
					actorUserId: "user-2",
				},
			}),
		);
		socket?.emitMessage("{not-json");
		socket?.emitMessage(
			JSON.stringify({
				event: "ORDER_CREATED",
				data: { orderId: "order-1" },
			}),
		);

		expect(messages).toEqual([
			{
				event: "MEMBER_ROLE_CHANGED",
				data: {
					userId: "user-1",
					role: "viewer",
					actorUserId: "user-2",
				},
			},
		]);

		client.disconnect();
	});

	test("forced close 4001 triggers onForcedClose once and does not reconnect", async () => {
		const { client, sockets, getForcedCloseCalls } = setup();

		client.connect();
		await waitFor(() => sockets.length === 1);

		const socket = sockets[0];
		socket?.emitClose(MEMBER_REMOVED_CLOSE_CODE, "member-removed");
		socket?.emitClose(MEMBER_REMOVED_CLOSE_CODE, "member-removed");

		await sleep(40);

		expect(getForcedCloseCalls()).toBe(1);
		expect(sockets.length).toBe(1);
	});

	test("normal close reconnects with a fresh token", async () => {
		const { client, sockets, getTokenCalls } = setup();

		client.connect();
		await waitFor(() => sockets.length === 1);

		sockets[0]?.emitClose(1006, "network");

		await waitFor(() => sockets.length === 2);

		expect(getTokenCalls()).toBe(2);
		expect(sockets[1]?.url).toContain("token=token-2");

		client.disconnect();
		await sleep(30);

		expect(sockets.length).toBe(2);
	});

	test("online event retries immediately instead of waiting for backoff", async () => {
		const { client, sockets } = setup({
			reconnectBaseDelayMs: 5000,
			reconnectMaxDelayMs: 5000,
		});

		client.connect();
		await waitFor(() => sockets.length === 1);

		sockets[0]?.emitClose(1006, "network");
		window.dispatchEvent(new Event("online"));

		await waitFor(() => sockets.length === 2, 100);

		client.disconnect();
	});

	test("disconnect closes the active socket and prevents reconnection", async () => {
		const { client, sockets } = setup();

		client.connect();
		await waitFor(() => sockets.length === 1);

		const socket = sockets[0];
		client.disconnect();
		socket?.emitClose(1006, "network");

		await sleep(30);

		expect(socket?.closed).toEqual([
			{ code: 1000, reason: "client-disconnect" },
		]);
		expect(sockets.length).toBe(1);
	});
});
