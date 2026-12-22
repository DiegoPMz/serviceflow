import {
	parseWorkspaceRealtimeMessage,
	type WorkspaceRealtimeMessage,
} from "./workspace-realtime.events";
import { buildWorkspaceRealtimeUrl } from "./workspace-realtime.url";

/**
 * Código de cierre de aplicación con el que el backend expulsa a un miembro
 * eliminado. Debe coincidir con `MEMBER_REMOVED_CLOSE_CODE` del backend.
 */
export const MEMBER_REMOVED_CLOSE_CODE = 4001;

export interface WorkspaceRealtimeSocket {
	onopen: ((event: unknown) => void) | null;
	onmessage: ((event: { data: unknown }) => void) | null;
	onclose: ((event: { code: number; reason: string }) => void) | null;
	onerror: ((event: unknown) => void) | null;
	close(code?: number, reason?: string): void;
}

export interface WorkspaceRealtimeClientOptions {
	apiUrl: string;
	workspaceId: string;
	getToken: () => Promise<string | null>;
	onMessage: (message: WorkspaceRealtimeMessage) => void;
	onForcedClose: () => void;
	webSocketFactory?: (url: string) => WorkspaceRealtimeSocket;
	reconnectBaseDelayMs?: number;
	reconnectMaxDelayMs?: number;
}

export interface WorkspaceRealtimeClient {
	connect(): void;
	disconnect(): void;
}

const createBrowserWebSocket = (url: string): WorkspaceRealtimeSocket =>
	new WebSocket(url) as unknown as WorkspaceRealtimeSocket;

export function createWorkspaceRealtimeClient({
	apiUrl,
	workspaceId,
	getToken,
	onMessage,
	onForcedClose,
	webSocketFactory = createBrowserWebSocket,
	reconnectBaseDelayMs = 1000,
	reconnectMaxDelayMs = 30_000,
}: WorkspaceRealtimeClientOptions): WorkspaceRealtimeClient {
	let stopped = true;
	let socket: WorkspaceRealtimeSocket | null = null;
	let connecting = false;
	let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
	let attempt = 0;
	let connectionVersion = 0;
	let forcedCloseHandled = false;

	const clearReconnectTimer = () => {
		if (reconnectTimer !== null) {
			clearTimeout(reconnectTimer);
			reconnectTimer = null;
		}
	};

	const addOnlineListener = () => {
		if (typeof window !== "undefined") {
			window.addEventListener("online", handleOnline);
		}
	};

	const removeOnlineListener = () => {
		if (typeof window !== "undefined") {
			window.removeEventListener("online", handleOnline);
		}
	};

	const scheduleReconnect = () => {
		if (stopped || reconnectTimer !== null) return;

		const exponential = Math.min(
			reconnectMaxDelayMs,
			reconnectBaseDelayMs * 2 ** attempt,
		);
		const jitter = exponential * 0.2 * Math.random();
		const delay = Math.min(
			reconnectMaxDelayMs,
			Math.round(exponential + jitter),
		);

		attempt += 1;
		reconnectTimer = setTimeout(() => {
			reconnectTimer = null;
			void openSocket();
		}, delay);
	};

	const openSocket = async () => {
		if (stopped || connecting || socket) return;

		const version = ++connectionVersion;
		connecting = true;

		const token: string | null = await getToken()
			.then((t) => t)
			.catch(() => null);

		if (stopped || version !== connectionVersion) {
			return;
		}

		if (!token) {
			connecting = false;
			scheduleReconnect();
			return;
		}

		let nextSocket: WorkspaceRealtimeSocket;

		try {
			nextSocket = webSocketFactory(
				buildWorkspaceRealtimeUrl(apiUrl, workspaceId, token),
			);
		} catch {
			connecting = false;
			scheduleReconnect();
			return;
		}

		connecting = false;
		socket = nextSocket;

		nextSocket.onopen = () => {
			if (stopped || socket !== nextSocket) return;
			attempt = 0;
		};

		nextSocket.onmessage = (event) => {
			if (stopped || socket !== nextSocket) return;
			if (typeof event.data !== "string") return;

			const message = parseWorkspaceRealtimeMessage(event.data);
			if (message) onMessage(message);
		};

		nextSocket.onerror = () => {
			// El evento de cierre (onclose) es el que programa la reconexión.
		};

		nextSocket.onclose = (event) => {
			if (socket === nextSocket) socket = null;
			if (stopped) return;

			if (event.code === MEMBER_REMOVED_CLOSE_CODE) {
				stopped = true;
				connectionVersion += 1;
				clearReconnectTimer();
				removeOnlineListener();

				if (!forcedCloseHandled) {
					forcedCloseHandled = true;
					onForcedClose();
				}

				return;
			}

			scheduleReconnect();
		};
	};

	const handleOnline = () => {
		if (stopped || connecting || socket) return;

		clearReconnectTimer();
		attempt = 0;
		void openSocket();
	};

	return {
		connect() {
			if (!stopped) return;

			stopped = false;
			forcedCloseHandled = false;
			attempt = 0;
			addOnlineListener();
			void openSocket();
		},

		disconnect() {
			stopped = true;
			connecting = false;
			connectionVersion += 1;
			clearReconnectTimer();
			removeOnlineListener();

			const currentSocket = socket;
			socket = null;

			if (!currentSocket) return;

			currentSocket.onopen = null;
			currentSocket.onmessage = null;
			currentSocket.onerror = null;
			currentSocket.onclose = null;

			try {
				currentSocket.close(1000, "client-disconnect");
			} catch {
				// El socket pudo cerrarse justo antes de desconectar.
			}
		},
	};
}
