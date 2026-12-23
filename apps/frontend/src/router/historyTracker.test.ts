import { describe, expect, test } from "bun:test";
import { HistoryTracker } from "./historyTracker";

describe("HistoryTracker", () => {
	test("records the previous href when the path changes", () => {
		const tracker = new HistoryTracker();

		tracker.handleBeforeNavigate({
			fromHref: "/clientes",
			toHref: "/clientes/123",
			pathChanged: true,
		});
		tracker.confirmNavigation("/clientes/123");

		expect(tracker.popPrevious("/clientes/123")).toBe("/clientes");
	});

	test("ignores search-only changes and navigations without a source", () => {
		const tracker = new HistoryTracker();

		tracker.handleBeforeNavigate({
			fromHref: "/workspace/1?page=1",
			toHref: "/workspace/1?page=2",
			pathChanged: false,
		});
		tracker.handleBeforeNavigate({
			toHref: "/workspace/1",
			pathChanged: true,
		});

		expect(tracker.popPrevious("/workspace/1?page=2")).toBeUndefined();
	});

	test("preserves the query string of the previous location", () => {
		const tracker = new HistoryTracker();
		const previousHref = "/workspace/1?page=2&search=impresora";

		tracker.handleBeforeNavigate({
			fromHref: previousHref,
			toHref: "/workspace/1/orden/abc",
			pathChanged: true,
		});
		tracker.confirmNavigation("/workspace/1/orden/abc");

		expect(tracker.popPrevious("/workspace/1/orden/abc")).toBe(previousHref);
	});

	test("does not re-push the route being abandoned when going back", () => {
		const tracker = new HistoryTracker();

		tracker.handleBeforeNavigate({
			fromHref: "/workspace/1",
			toHref: "/workspace/1/clientes/123",
			pathChanged: true,
		});
		tracker.confirmNavigation("/workspace/1/clientes/123");

		expect(tracker.popPrevious("/workspace/1/clientes/123")).toBe(
			"/workspace/1",
		);

		tracker.handleBeforeNavigate({
			fromHref: "/workspace/1/clientes/123",
			toHref: "/workspace/1",
			pathChanged: true,
		});
		tracker.confirmNavigation("/workspace/1");

		expect(tracker.popPrevious("/workspace/1")).toBeUndefined();
	});

	test("records again after a cancelled go-back navigation", () => {
		const tracker = new HistoryTracker();

		tracker.handleBeforeNavigate({
			fromHref: "/workspace/1",
			toHref: "/workspace/1/clientes/123",
			pathChanged: true,
		});
		tracker.confirmNavigation("/workspace/1/clientes/123");

		expect(tracker.popPrevious("/workspace/1/clientes/123")).toBe(
			"/workspace/1",
		);
		tracker.clearPendingBack();

		tracker.handleBeforeNavigate({
			fromHref: "/workspace/1/clientes/123",
			toHref: "/workspace/1/orden/abc",
			pathChanged: true,
		});
		tracker.confirmNavigation("/workspace/1/orden/abc");

		expect(tracker.popPrevious("/workspace/1/orden/abc")).toBe(
			"/workspace/1/clientes/123",
		);
	});

	test("rolls back an unconfirmed push when the navigation is cancelled", () => {
		const tracker = new HistoryTracker();

		tracker.handleBeforeNavigate({
			fromHref: "/workspace/1/clientes",
			toHref: "/workspace/1/clientes/123",
			pathChanged: true,
		});

		tracker.handleBeforeNavigate({
			fromHref: "/workspace/1/clientes",
			toHref: "/workspace/1/clientes?page=2",
			pathChanged: false,
		});

		expect(tracker.popPrevious("/workspace/1/clientes?page=2")).toBeUndefined();
	});

	test("resets when entering or switching workspaces", () => {
		const tracker = new HistoryTracker();

		tracker.handleBeforeNavigate({
			fromHref: "/workspace/1",
			toHref: "/workspace/1/clientes/123",
			pathChanged: true,
		});
		tracker.confirmNavigation("/workspace/1/clientes/123");

		tracker.handleBeforeNavigate({
			fromHref: "/workspace/1/clientes/123",
			toHref: "/workspace/2",
			pathChanged: true,
		});
		tracker.confirmNavigation("/workspace/2");

		expect(tracker.popPrevious("/workspace/2")).toBeUndefined();
	});

	test("deduplicates visited routes and keeps only the latest entries", () => {
		const tracker = new HistoryTracker(3);

		for (let index = 0; index < 5; index++) {
			tracker.handleBeforeNavigate({
				fromHref: `/workspace/1/seccion/${index}`,
				toHref: `/workspace/1/seccion/${index + 1}`,
				pathChanged: true,
			});
			tracker.confirmNavigation(`/workspace/1/seccion/${index + 1}`);
		}

		expect(tracker.popPrevious("/workspace/1/seccion/5")).toBe(
			"/workspace/1/seccion/4",
		);
		expect(tracker.popPrevious("/workspace/1/seccion/4")).toBe(
			"/workspace/1/seccion/3",
		);
		expect(tracker.popPrevious("/workspace/1/seccion/3")).toBe(
			"/workspace/1/seccion/2",
		);
		expect(tracker.popPrevious("/workspace/1/seccion/2")).toBeUndefined();
	});

	test("does not navigate back to the current href", () => {
		const tracker = new HistoryTracker();

		tracker.handleBeforeNavigate({
			fromHref: "/workspace/1/clientes/123",
			toHref: "/workspace/1/clientes/123/detalle",
			pathChanged: true,
		});
		tracker.confirmNavigation("/workspace/1/clientes/123/detalle");

		expect(tracker.popPrevious("/workspace/1/clientes/123/detalle")).toBe(
			"/workspace/1/clientes/123",
		);
		expect(tracker.popPrevious("/workspace/1/clientes/123")).toBeUndefined();
	});
});
