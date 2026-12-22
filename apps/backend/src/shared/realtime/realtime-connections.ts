/**
 * Código de cierre de aplicación (rango 4000-4999) que indica al cliente que
 * fue expulsado del workspace. El frontend lo distingue de una caída de red
 * para limpiar la caché y redirigir en lugar de reconectar.
 */
export const MEMBER_REMOVED_CLOSE_CODE = 4001;
export const MEMBER_REMOVED_CLOSE_REASON = "member-removed";

export interface RealtimeConnection {
	close(code?: number, reason?: string): void;
}

interface RegisterInput {
	workspaceId: string;
	userId: string;
	connection: RealtimeConnection;
}

export interface RealtimeConnections {
	register(input: RegisterInput): void;
	unregister(input: RegisterInput): void;
	closeUser(workspaceId: string, userId: string): void;
}

/**
 * Registro en memoria de conexiones WebSocket por workspace y usuario.
 * Permite cerrar a un usuario expulsado del lado del servidor, sin depender
 * de que su cliente coopere. Solo es válido con una única instancia del
 * backend; con varias haría falta un pub/sub compartido.
 */
export const createRealtimeConnections = (): RealtimeConnections => {
	const byWorkspace = new Map<string, Map<string, Set<RealtimeConnection>>>();

	return {
		register({ workspaceId, userId, connection }) {
			let byUser = byWorkspace.get(workspaceId);

			if (!byUser) {
				byUser = new Map();
				byWorkspace.set(workspaceId, byUser);
			}

			let connections = byUser.get(userId);

			if (!connections) {
				connections = new Set();
				byUser.set(userId, connections);
			}

			connections.add(connection);
		},

		unregister({ workspaceId, userId, connection }: RegisterInput) {
			const byUser = byWorkspace.get(workspaceId);
			if (!byUser) return;

			const connections = byUser.get(userId);
			if (!connections) return;

			connections.delete(connection);

			if (connections.size === 0) {
				byUser.delete(userId);
			}

			if (byUser.size === 0) {
				byWorkspace.delete(workspaceId);
			}
		},

		closeUser(workspaceId, userId) {
			const byUser = byWorkspace.get(workspaceId);
			if (!byUser) return;

			const connections = byUser.get(userId);
			if (!connections) return;

			byUser.delete(userId);

			if (byUser.size === 0) {
				byWorkspace.delete(workspaceId);
			}

			for (const connection of connections) {
				try {
					connection.close(
						MEMBER_REMOVED_CLOSE_CODE,
						MEMBER_REMOVED_CLOSE_REASON,
					);
				} catch {
					// El socket pudo cerrarse entre el registro y este punto.
				}
			}
		},
	};
};
