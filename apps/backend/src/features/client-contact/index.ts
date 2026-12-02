import type { AuthPlugin } from "@serviceflow/backend/shared/http/auth-plugin";
import { workspaceAuthPlugin } from "@serviceflow/backend/shared/http/workspace-auth-plugin";
import {
	clientContactIdSchema,
	clientIdSchema,
	createClientContactBodySchema,
	listClientContactsQuerySchema,
	updateClientContactBodySchema,
	workspaceIdSchema,
} from "@serviceflow/schemas";
import Elysia, { t } from "elysia";
import type { ClientRepository } from "../client/common/client-repository";
import type { WorkspaceAuthorization } from "../workspace/common/workspace-authorization";
import {
	WORKSPACE_ROLES,
	WORKSPACE_ROLES_ARRAY,
} from "../workspace/common/workspace-member.model";
import type { ClientContactRepository } from "./common/client-contact-repository";
import { createClientContactHandler } from "./create-client-contact";
import { deactivateClientContactHandler } from "./deactivate-client-contact";
import { getClientContactHandler } from "./get-client-contact";
import { paginatedClientContactsHandler } from "./paginated-client-contacts";
import { updateClientContactHandler } from "./update-client-contact";

export interface ClientContactDependencies {
	clientContactRepository: ClientContactRepository;
	clientRepository: ClientRepository;
	workspaceAuthorization: WorkspaceAuthorization;
}

export const clientContactRoutes = (
	auth: AuthPlugin,
	deps: ClientContactDependencies,
) =>
	new Elysia({ prefix: "/v1/workspaces" })
		.use(workspaceAuthPlugin(auth, deps.workspaceAuthorization))
		.guard({ auth: true })

		// ---------------------------------------------------------------------
		// 1. POST /v1/workspaces/:workspaceId/clients/:clientId/contacts
		// ---------------------------------------------------------------------
		.post(
			"/:workspaceId/clients/:clientId/contacts",
			async ({ params, body, status }) => {
				const result = await createClientContactHandler({
					command: {
						workspaceId: params.workspaceId,
						clientId: params.clientId,
						name: body.name,
						email: body.email ?? null,
						phoneNumber: body.phoneNumber ?? null,
					},
					clientRepository: deps.clientRepository,
					clientContactRepository: deps.clientContactRepository,
				});

				if (result.isFailure) {
					return status(result.error.statusCode, { ...result.error });
				}

				return status("Created", { clientContactId: result.value });
			},
			{
				params: t.Object({
					workspaceId: workspaceIdSchema,
					clientId: clientIdSchema,
				}),
				body: createClientContactBodySchema,
				workspaceAuth: {
					requiredRoles: [
						WORKSPACE_ROLES.OWNER,
						WORKSPACE_ROLES.ADMIN,
						WORKSPACE_ROLES.TECHNICIAN,
					],
				},
			},
		)

		// ---------------------------------------------------------------------
		// 2. GET /v1/workspaces/:workspaceId/clients/:clientId/contacts
		// ---------------------------------------------------------------------
		.get(
			"/:workspaceId/clients/:clientId/contacts",
			async ({ params, query, status }) => {
				const result = await paginatedClientContactsHandler({
					query: {
						workspaceId: params.workspaceId,
						clientId: params.clientId,
						paginationRequest: {
							limit: query.limit ?? 20,
							cursor: query.cursor,
							orderBy: query.orderBy ?? "name",
							direction: query.direction ?? "asc",
							search: query.search,
						},
					},
					repository: deps.clientContactRepository,
					clientRepository: deps.clientRepository,
				});

				if (result.isFailure) {
					return status(result.error.statusCode, { ...result.error });
				}

				return status("OK", result.value);
			},
			{
				params: t.Object({
					workspaceId: workspaceIdSchema,
					clientId: clientIdSchema,
				}),
				query: listClientContactsQuerySchema,
				workspaceAuth: {
					requiredRoles: [...WORKSPACE_ROLES_ARRAY],
				},
			},
		)

		// ---------------------------------------------------------------------
		// 3. GET /v1/workspaces/:workspaceId/clients/:clientId/contacts/:contactId
		// ---------------------------------------------------------------------
		.get(
			"/:workspaceId/clients/:clientId/contacts/:contactId",
			async ({ params, status }) => {
				const result = await getClientContactHandler({
					query: {
						workspaceId: params.workspaceId,
						clientId: params.clientId,
						contactId: params.contactId,
					},
					repository: deps.clientContactRepository,
				});

				if (result.isFailure) {
					return status(result.error.statusCode, { ...result.error });
				}

				return status("OK", result.value);
			},
			{
				params: t.Object({
					workspaceId: workspaceIdSchema,
					clientId: clientIdSchema,
					contactId: clientContactIdSchema,
				}),
				workspaceAuth: {
					requiredRoles: [...WORKSPACE_ROLES_ARRAY],
				},
			},
		)

		// ---------------------------------------------------------------------
		// 4. PATCH /v1/workspaces/:workspaceId/clients/:clientId/contacts/:contactId
		// ---------------------------------------------------------------------
		.patch(
			"/:workspaceId/clients/:clientId/contacts/:contactId",
			async ({ params, body, status }) => {
				const result = await updateClientContactHandler({
					command: {
						workspaceId: params.workspaceId,
						clientId: params.clientId,
						contactId: params.contactId,
						name: body.name,
						email: body.email,
						phoneNumber: body.phoneNumber,
					},
					repository: deps.clientContactRepository,
				});

				if (result.isFailure) {
					return status(result.error.statusCode, { ...result.error });
				}

				return status("OK");
			},
			{
				params: t.Object({
					workspaceId: workspaceIdSchema,
					clientId: clientIdSchema,
					contactId: clientContactIdSchema,
				}),
				body: updateClientContactBodySchema,
				workspaceAuth: {
					requiredRoles: [
						WORKSPACE_ROLES.OWNER,
						WORKSPACE_ROLES.ADMIN,
						WORKSPACE_ROLES.TECHNICIAN,
					],
				},
			},
		)

		// ---------------------------------------------------------------------
		// 5. DELETE /v1/workspaces/:workspaceId/clients/:clientId/contacts/:contactId
		// ---------------------------------------------------------------------
		.delete(
			"/:workspaceId/clients/:clientId/contacts/:contactId",
			async ({ params, status }) => {
				const result = await deactivateClientContactHandler({
					command: {
						workspaceId: params.workspaceId,
						clientId: params.clientId,
						contactId: params.contactId,
					},
					repository: deps.clientContactRepository,
				});

				if (result.isFailure) {
					return status(result.error.statusCode, { ...result.error });
				}

				return status("OK");
			},
			{
				params: t.Object({
					workspaceId: workspaceIdSchema,
					clientId: clientIdSchema,
					contactId: clientContactIdSchema,
				}),
				workspaceAuth: {
					requiredRoles: [
						WORKSPACE_ROLES.OWNER,
						WORKSPACE_ROLES.ADMIN,
						WORKSPACE_ROLES.TECHNICIAN,
					],
				},
			},
		);
