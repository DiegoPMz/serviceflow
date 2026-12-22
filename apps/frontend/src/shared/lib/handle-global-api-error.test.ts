import { beforeEach, describe, expect, mock, test } from "bun:test";
import { WORKSPACE_ERROR_CODES } from "@serviceflow/error-codes";
import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "./api-error";

const toastErrorMock = mock(() => "toast-id");
const toastInfoMock = mock(() => "toast-id");
const toastWarningMock = mock(() => "toast-id");

mock.module("sonner", () => ({
	toast: {
		error: toastErrorMock,
		info: toastInfoMock,
		warning: toastWarningMock,
	},
}));

const { handleGlobalApiError, isGlobalAccessError } = await import(
	"./handle-global-api-error"
);
const { notifyTeamError } = await import(
	"../../features/workpace/common/notify-team-error"
);

const WORKSPACE_ID = "workspace-1";

function createRouter(
	pathname: string,
	workspaceId: string | null = WORKSPACE_ID,
) {
	const navigations: Array<{ to: string; replace?: boolean }> = [];

	return {
		navigations,
		router: {
			state: {
				location: { pathname },
				matches: workspaceId ? [{ params: { workspaceId } }] : [],
			},
			navigate: async (options: { to: string; replace?: boolean }) => {
				navigations.push(options);
			},
		},
	};
}

beforeEach(() => {
	toastErrorMock.mockClear();
	toastInfoMock.mockClear();
	toastWarningMock.mockClear();
});

describe("handleGlobalApiError", () => {
	test("NOT_A_MEMBER clears workspace cache, shows one toast and redirects home", async () => {
		const queryClient = new QueryClient();
		const { router, navigations } = createRouter(
			`/workspace/${WORKSPACE_ID}/equipo`,
		);

		queryClient.setQueryData(["workspace-summary", WORKSPACE_ID], {
			userRole: "admin",
		});
		queryClient.setQueryData(["workspaces", "paginated", {}], {
			pages: [],
			pageParams: [],
		});

		await handleGlobalApiError(
			new ApiError(WORKSPACE_ERROR_CODES.NOT_A_MEMBER, "No eres miembro", 403),
			{ queryClient, router },
		);

		expect(
			queryClient.getQueryData(["workspace-summary", WORKSPACE_ID]),
		).toBeUndefined();
		expect(
			queryClient.getQueryData(["workspaces", "paginated", {}]),
		).toBeUndefined();
		expect(navigations).toEqual([{ to: "/", replace: true }]);
		expect(toastErrorMock).toHaveBeenCalledTimes(1);
		expect(toastErrorMock).toHaveBeenCalledWith(
			"Ya no tienes acceso a este espacio de trabajo.",
			expect.objectContaining({ id: "workspace-access" }),
		);
	});

	test("NOT_A_MEMBER outside a workspace does not navigate", async () => {
		const queryClient = new QueryClient();
		const { router, navigations } = createRouter("/", null);

		await handleGlobalApiError(
			new ApiError(WORKSPACE_ERROR_CODES.NOT_A_MEMBER, "No eres miembro", 403),
			{ queryClient, router },
		);

		expect(navigations).toEqual([]);
		expect(toastErrorMock).toHaveBeenCalledTimes(1);
	});

	test("INSUFFICIENT_PERMISSIONS invalidates summary and members and shows a toast", async () => {
		const queryClient = new QueryClient();
		const { router, navigations } = createRouter(
			`/workspace/${WORKSPACE_ID}/equipo`,
		);
		const membersKey = [
			"workspace-members",
			"paginated",
			WORKSPACE_ID,
			{ limit: 10 },
		];

		queryClient.setQueryData(["workspace-summary", WORKSPACE_ID], {
			userRole: "admin",
		});
		queryClient.setQueryData(membersKey, { pages: [], pageParams: [] });

		await handleGlobalApiError(
			new ApiError(
				WORKSPACE_ERROR_CODES.INSUFFICIENT_PERMISSIONS,
				"Permisos insuficientes",
				403,
			),
			{ queryClient, router },
		);

		expect(
			queryClient.getQueryState(["workspace-summary", WORKSPACE_ID])
				?.isInvalidated,
		).toBe(true);
		expect(queryClient.getQueryState(membersKey)?.isInvalidated).toBe(true);
		expect(navigations).toEqual([]);
		expect(toastErrorMock).toHaveBeenCalledWith(
			"Tu rol ya no permite esta acción.",
			expect.objectContaining({
				id: "workspace-permissions",
				description: "Permisos insuficientes",
			}),
		);
	});

	test("ignores errors that are not global access errors", async () => {
		const queryClient = new QueryClient();
		const { router, navigations } = createRouter(
			`/workspace/${WORKSPACE_ID}/equipo`,
		);

		await handleGlobalApiError(
			new ApiError(WORKSPACE_ERROR_CODES.NOT_FOUND, "No existe", 404),
			{ queryClient, router },
		);
		await handleGlobalApiError(new Error("boom"), { queryClient, router });

		expect(navigations).toEqual([]);
		expect(toastErrorMock).not.toHaveBeenCalled();
	});

	test("isGlobalAccessError recognizes only access codes", () => {
		expect(
			isGlobalAccessError(
				new ApiError(WORKSPACE_ERROR_CODES.NOT_A_MEMBER, "x", 403),
			),
		).toBe(true);
		expect(
			isGlobalAccessError(
				new ApiError(WORKSPACE_ERROR_CODES.INSUFFICIENT_PERMISSIONS, "x", 403),
			),
		).toBe(true);
		expect(
			isGlobalAccessError(
				new ApiError(WORKSPACE_ERROR_CODES.NOT_FOUND, "x", 404),
			),
		).toBe(false);
		expect(isGlobalAccessError(new Error("x"))).toBe(false);
	});

	test("notifyTeamError skips errors handled globally", () => {
		notifyTeamError(
			new ApiError(
				WORKSPACE_ERROR_CODES.INSUFFICIENT_PERMISSIONS,
				"Permisos insuficientes",
				403,
			),
			"No se pudo",
		);
		notifyTeamError(
			new ApiError(WORKSPACE_ERROR_CODES.NOT_FOUND, "No existe", 404),
			"No se pudo",
		);

		expect(toastErrorMock).toHaveBeenCalledTimes(1);
	});
});
