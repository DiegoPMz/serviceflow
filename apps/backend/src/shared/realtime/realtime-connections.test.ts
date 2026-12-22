import { describe, expect, mock, test } from "bun:test";
import {
	createRealtimeConnections,
	MEMBER_REMOVED_CLOSE_CODE,
	MEMBER_REMOVED_CLOSE_REASON,
} from "./realtime-connections";

const createConnection = () => ({
	close: mock(() => {}),
});

describe("RealtimeConnections", () => {
	test("closes only the connections of the given user in the given workspace", () => {
		const connections = createRealtimeConnections();

		const first = createConnection();
		const second = createConnection();
		const otherUser = createConnection();
		const otherWorkspace = createConnection();

		connections.register({
			workspaceId: "workspace-1",
			userId: "user-1",
			connection: first,
		});
		connections.register({
			workspaceId: "workspace-1",
			userId: "user-1",
			connection: second,
		});
		connections.register({
			workspaceId: "workspace-1",
			userId: "user-2",
			connection: otherUser,
		});
		connections.register({
			workspaceId: "workspace-2",
			userId: "user-1",
			connection: otherWorkspace,
		});

		connections.closeUser("workspace-1", "user-1");

		expect(first.close).toHaveBeenCalledWith(
			MEMBER_REMOVED_CLOSE_CODE,
			MEMBER_REMOVED_CLOSE_REASON,
		);
		expect(second.close).toHaveBeenCalledWith(
			MEMBER_REMOVED_CLOSE_CODE,
			MEMBER_REMOVED_CLOSE_REASON,
		);
		expect(otherUser.close).not.toHaveBeenCalled();
		expect(otherWorkspace.close).not.toHaveBeenCalled();
	});

	test("does not close a connection that was already unregistered", () => {
		const connections = createRealtimeConnections();
		const connection = createConnection();

		connections.register({
			workspaceId: "workspace-1",
			userId: "user-1",
			connection,
		});
		connections.unregister({
			workspaceId: "workspace-1",
			userId: "user-1",
			connection,
		});

		connections.closeUser("workspace-1", "user-1");

		expect(connection.close).not.toHaveBeenCalled();
	});

	test("is idempotent when unregistering unknown workspaces, users, or connections", () => {
		const connections = createRealtimeConnections();
		const connection = createConnection();

		expect(() =>
			connections.unregister({
				workspaceId: "missing",
				userId: "missing",
				connection,
			}),
		).not.toThrow();

		connections.register({
			workspaceId: "workspace-1",
			userId: "user-1",
			connection,
		});

		connections.unregister({
			workspaceId: "workspace-1",
			userId: "missing",
			connection,
		});
		connections.unregister({
			workspaceId: "workspace-1",
			userId: "user-1",
			connection: createConnection(),
		});

		connections.closeUser("workspace-1", "user-1");

		expect(connection.close).toHaveBeenCalledTimes(1);
	});

	test("deduplicates repeated registrations of the same connection", () => {
		const connections = createRealtimeConnections();
		const connection = createConnection();

		connections.register({
			workspaceId: "workspace-1",
			userId: "user-1",
			connection,
		});
		connections.register({
			workspaceId: "workspace-1",
			userId: "user-1",
			connection,
		});

		connections.closeUser("workspace-1", "user-1");

		expect(connection.close).toHaveBeenCalledTimes(1);
	});

	test("is idempotent when closing a user twice", () => {
		const connections = createRealtimeConnections();
		const connection = createConnection();

		connections.register({
			workspaceId: "workspace-1",
			userId: "user-1",
			connection,
		});

		connections.closeUser("workspace-1", "user-1");
		connections.closeUser("workspace-1", "user-1");

		expect(connection.close).toHaveBeenCalledTimes(1);
	});

	test("ignores unknown workspaces and users", () => {
		const connections = createRealtimeConnections();

		expect(() => connections.closeUser("missing", "missing")).not.toThrow();

		const connection = createConnection();
		connections.register({
			workspaceId: "workspace-1",
			userId: "user-1",
			connection,
		});

		connections.closeUser("workspace-1", "missing");
		connections.closeUser("missing", "user-1");

		expect(connection.close).not.toHaveBeenCalled();
	});

	test("keeps closing remaining connections when one throws", () => {
		const connections = createRealtimeConnections();
		const failing = {
			close: mock(() => {
				throw new Error("socket already closed");
			}),
		};
		const healthy = createConnection();

		connections.register({
			workspaceId: "workspace-1",
			userId: "user-1",
			connection: failing,
		});
		connections.register({
			workspaceId: "workspace-1",
			userId: "user-1",
			connection: healthy,
		});

		expect(() => connections.closeUser("workspace-1", "user-1")).not.toThrow();
		expect(healthy.close).toHaveBeenCalledWith(
			MEMBER_REMOVED_CLOSE_CODE,
			MEMBER_REMOVED_CLOSE_REASON,
		);
	});

	test("cleans up workspace state after the last client disconnects", () => {
		const connections = createRealtimeConnections();
		const connection = createConnection();

		connections.register({
			workspaceId: "workspace-1",
			userId: "user-1",
			connection,
		});
		connections.unregister({
			workspaceId: "workspace-1",
			userId: "user-1",
			connection,
		});

		// Volver a registrar y cerrar debe seguir funcionando tras la limpieza.
		connections.register({
			workspaceId: "workspace-1",
			userId: "user-1",
			connection,
		});
		connections.closeUser("workspace-1", "user-1");

		expect(connection.close).toHaveBeenCalledTimes(1);
	});
});
