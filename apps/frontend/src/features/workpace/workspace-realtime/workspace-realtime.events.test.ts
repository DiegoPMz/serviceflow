import { describe, expect, test } from "bun:test";
import { parseWorkspaceRealtimeMessage } from "./workspace-realtime.events";

describe("parseWorkspaceRealtimeMessage", () => {
	test("parses MEMBER_ROLE_CHANGED", () => {
		expect(
			parseWorkspaceRealtimeMessage(
				JSON.stringify({
					event: "MEMBER_ROLE_CHANGED",
					data: {
						userId: "user-1",
						role: "admin",
						actorUserId: "user-2",
					},
				}),
			),
		).toEqual({
			event: "MEMBER_ROLE_CHANGED",
			data: {
				userId: "user-1",
				role: "admin",
				actorUserId: "user-2",
			},
		});
	});

	test("parses MEMBER_REMOVED", () => {
		expect(
			parseWorkspaceRealtimeMessage(
				JSON.stringify({
					event: "MEMBER_REMOVED",
					data: {
						userId: "user-1",
						actorUserId: "user-2",
					},
				}),
			),
		).toEqual({
			event: "MEMBER_REMOVED",
			data: {
				userId: "user-1",
				actorUserId: "user-2",
			},
		});
	});

	test("returns null for invalid JSON", () => {
		expect(parseWorkspaceRealtimeMessage("{")).toBeNull();
	});

	test("ignores unknown events", () => {
		expect(
			parseWorkspaceRealtimeMessage(
				JSON.stringify({
					event: "ORDER_CREATED",
					data: { orderId: "order-1" },
				}),
			),
		).toBeNull();
	});

	test("returns null for invalid role or missing fields", () => {
		expect(
			parseWorkspaceRealtimeMessage(
				JSON.stringify({
					event: "MEMBER_ROLE_CHANGED",
					data: {
						userId: "user-1",
						role: "superadmin",
						actorUserId: "user-2",
					},
				}),
			),
		).toBeNull();

		expect(
			parseWorkspaceRealtimeMessage(
				JSON.stringify({
					event: "MEMBER_REMOVED",
					data: { userId: "user-1" },
				}),
			),
		).toBeNull();
	});
});
