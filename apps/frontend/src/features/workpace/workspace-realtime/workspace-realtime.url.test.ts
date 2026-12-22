import { describe, expect, test } from "bun:test";
import { buildWorkspaceRealtimeUrl } from "./workspace-realtime.url";

describe("buildWorkspaceRealtimeUrl", () => {
	test("converts http to ws and includes token and workspace id", () => {
		expect(
			buildWorkspaceRealtimeUrl(
				"http://localhost:3000",
				"workspace-1",
				"clerk-token",
			),
		).toBe(
			"ws://localhost:3000/v1/realtime/workspaces/workspace-1?token=clerk-token",
		);
	});

	test("converts https to wss", () => {
		expect(
			buildWorkspaceRealtimeUrl(
				"https://api.serviceflow.test/",
				"workspace-2",
				"jwt.token.value",
			),
		).toBe(
			"wss://api.serviceflow.test/v1/realtime/workspaces/workspace-2?token=jwt.token.value",
		);
	});

	test("encodes the workspace id", () => {
		expect(
			buildWorkspaceRealtimeUrl(
				"http://localhost:3000",
				"workspace/with space",
				"token",
			),
		).toBe(
			"ws://localhost:3000/v1/realtime/workspaces/workspace%2Fwith%20space?token=token",
		);
	});
});
