const DEFAULT_MAX_ENTRIES = 50;
const WORKSPACE_PATH_PATTERN = /^\/workspace\/([^/?#]+)/;

export type HistoryNavigation = {
	fromHref?: string;
	toHref: string;
	pathChanged: boolean;
};

function getWorkspaceIdFromHref(href: string | undefined) {
	if (!href) return undefined;

	const pathname = href.split(/[?#]/, 1)[0] ?? "";
	const workspaceId = WORKSPACE_PATH_PATTERN.exec(pathname)?.[1];

	if (!workspaceId || workspaceId === "crear") return undefined;

	return workspaceId;
}

export class HistoryTracker {
	private stack: string[] = [];
	private pendingPush: { entry: string; toHref: string } | null = null;
	private pendingBack: { fromHref: string; targetHref: string } | null = null;

	constructor(private readonly maxEntries = DEFAULT_MAX_ENTRIES) {}

	handleBeforeNavigate({ fromHref, toHref, pathChanged }: HistoryNavigation) {
		const fromWorkspaceId = getWorkspaceIdFromHref(fromHref);
		const toWorkspaceId = getWorkspaceIdFromHref(toHref);

		if (fromWorkspaceId !== toWorkspaceId) {
			this.reset();
			return;
		}

		const pendingBack = this.pendingBack;
		this.pendingBack = null;

		if (
			pendingBack &&
			pendingBack.fromHref === fromHref &&
			pendingBack.targetHref === toHref
		) {
			this.rollbackPendingPush();
			return;
		}

		this.rollbackPendingPush();

		if (!fromHref || !pathChanged) return;

		const existingIndex = this.stack.lastIndexOf(fromHref);
		if (existingIndex !== -1) {
			this.stack.splice(existingIndex, 1);
		}

		this.stack.push(fromHref);

		if (this.stack.length > this.maxEntries) {
			this.stack.splice(0, this.stack.length - this.maxEntries);
		}

		this.pendingPush = { entry: fromHref, toHref };
	}

	confirmNavigation(toHref: string) {
		if (this.pendingPush?.toHref === toHref) {
			this.pendingPush = null;
		}
	}

	popPrevious(currentHref: string) {
		if (this.pendingPush?.toHref === currentHref) {
			this.pendingPush = null;
		} else {
			this.rollbackPendingPush();
		}

		this.removeAll(currentHref);

		const previousHref = this.stack.pop();
		if (!previousHref || previousHref === currentHref) return undefined;

		this.removeAll(previousHref);
		this.pendingBack = { fromHref: currentHref, targetHref: previousHref };

		return previousHref;
	}

	clearPendingBack() {
		this.pendingBack = null;
	}

	reset() {
		this.stack = [];
		this.pendingPush = null;
		this.pendingBack = null;
	}

	private removeAll(href: string) {
		for (let index = this.stack.length - 1; index >= 0; index--) {
			if (this.stack[index] === href) {
				this.stack.splice(index, 1);
			}
		}
	}

	private rollbackPendingPush() {
		const pendingPush = this.pendingPush;
		this.pendingPush = null;

		if (!pendingPush) return;

		const index = this.stack.lastIndexOf(pendingPush.entry);
		if (index !== -1) {
			this.stack.splice(index, 1);
		}
	}
}

export const historyTracker = new HistoryTracker();
