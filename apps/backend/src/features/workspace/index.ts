import type {
	DatabaseClient,
	DatabaseType,
} from "@serviceflow/backend/shared/database";
import type { AuthPlugin } from "@serviceflow/backend/shared/http/auth-plugin";
import { workspaceAuthPlugin } from "@serviceflow/backend/shared/http/workspace-auth-plugin";
import type { PublicAssetStorage } from "@serviceflow/backend/shared/object-storage/storage-service";
import type { RealtimeConnections } from "@serviceflow/backend/shared/realtime/realtime-connections";
import type { RealtimePublisher } from "@serviceflow/backend/shared/realtime/realtime-publisher";
import {
	confirmLogoUploadBodySchema,
	createWorkspaceBodySchema,
	invitationTokenHashSchema,
	invitationTokenSchema,
	inviteUserToWorkspaceBodySchema,
	listWorkspaceInvitationsQuerySchema,
	listWorkspaceMembersQuerySchema,
	listWorkspacesQuerySchema,
	logoUploadUrlBodySchema,
	updateWorkspaceBodySchema,
	updateWorkspaceMemberRoleBodySchema,
	workspaceIdSchema,
} from "@serviceflow/schemas";
import Elysia, { t } from "elysia";
import type { UserRepository } from "../user/common/user-repository";
import { acceptWorkspaceInvitationHandler } from "./accept-workspace-invitation";
import { cancelWorkspaceInvitationHandler } from "./cancel-workspace-invitation";
import type { MailService } from "./common/mail-service";
import type { WorkspaceAuthorization } from "./common/workspace-authorization";
import type { WorkspaceInvitationRepository } from "./common/workspace-invitation-repository";
import {
	WORKSPACE_ROLES,
	WORKSPACE_ROLES_ARRAY,
} from "./common/workspace-member.model";
import type { WorkspaceMemberRepository } from "./common/workspace-member.repository";
import {
	publishMemberRemoved,
	publishMemberRoleChanged,
} from "./common/workspace-realtime-events";
import type { WorkspaceRepository } from "./common/workspace-repository";
import type { WorkspacesUnitOfWork } from "./common/workspaces.unit-of-work";
import { confirmLogoUploadHandler } from "./confirm-logo-upload";
import { createWorkspace } from "./create-workspace";
import { getWorkspaceInvitationHandler } from "./get-workspace-invitation";
import { getWorkspaceSettingsHandler } from "./get-workspace-settings";
import { getWorkspaceSummaryHandler } from "./get-workspace-summary";
import { inviteUserToWorkspaceHandler } from "./invite-user-to-workspace";
import { LogoUpdateUrlHandler } from "./logo-update-url";
import { LogoUploadUrlHandler } from "./logo-upload-url";
import {
	getPaginatedWorkspaceInvitations,
	type WorkspaceInvitationOrderBy,
} from "./paginated-workspace-invitations";
import {
	getPaginatedWorkspaceMembers,
	type WorkspaceMemberOrderBy,
} from "./paginated-workspace-members";
import { getPaginatedWorkspaces } from "./paginated-workspaces";
import { rejectWorkspaceInvitationHandler } from "./reject-workspace-invitation";
import { removeWorkspaceMemberHandler } from "./remove-workspace-member";
import { updateWorkspaceHandler } from "./update-workspace";
import { updateWorkspaceLogoHandler } from "./update-workspace-logo";
import { updateWorkspaceMemberRoleHandler } from "./update-workspace-member-role";

export interface WorkspaceDependencies {
	publicAssetStorage: PublicAssetStorage;

	mailService: MailService;
	workspaceRepository: WorkspaceRepository;
	workspaceInvitationRepository: WorkspaceInvitationRepository;
	memberRepository: WorkspaceMemberRepository;
	workspaceAuthorization: WorkspaceAuthorization;
	unitOfWork: WorkspacesUnitOfWork;
	userRepository: UserRepository;
	appUrl: string;
	db: DatabaseClient | DatabaseType;
	realtimePublisher: RealtimePublisher;
	realtimeConnections: RealtimeConnections;
}

const OWNER_ADMIN_ROLES = [WORKSPACE_ROLES.OWNER, WORKSPACE_ROLES.ADMIN];

export const workspaceRoutes = (
	auth: AuthPlugin,
	deps: WorkspaceDependencies,
) =>
	new Elysia({ prefix: "/v1/workspaces" })
		.use(workspaceAuthPlugin(auth, deps.workspaceAuthorization))
		.guard({ auth: true })

		// ---------------------------------------------------------------------
		// 1. POST /v1/workspaces - Crear un Workspace
		// ---------------------------------------------------------------------
		.post(
			"/",
			async ({ body, auth, status }) => {
				const result = await createWorkspace({
					command: {
						userId: auth.userId,
						workspaceName: body.workspaceName,
						companyDetails: body.companyDetails,
					},
					repository: deps.workspaceRepository,
				});

				if (result.isFailure) {
					return status(result.error.statusCode, { ...result.error });
				}

				return status("Created", result.value);
			},
			{
				body: createWorkspaceBodySchema,
				workspaceAuth: {
					enabled: false,
				},
			},
		)

		// ---------------------------------------------------------------------
		// 2. GET /v1/workspaces - Listar Workspaces Paginados
		// ---------------------------------------------------------------------
		.get(
			"/",
			async ({ query, auth, status }) => {
				const result = await getPaginatedWorkspaces({
					query: {
						userId: auth.userId,
						paginationRequest: {
							limit: query.limit ?? 10,
							cursor: query.cursor,
							orderBy: query.orderBy ?? "id",
							direction: query.direction ?? "asc",
							search: query.search,
						},
					},
					publicAssetStorage: deps.publicAssetStorage,
					repository: deps.workspaceRepository,
				});

				if (result.isFailure) {
					return status(result.error.statusCode, { ...result.error });
				}

				return status("OK", result.value);
			},
			{
				query: listWorkspacesQuerySchema,
				workspaceAuth: {
					enabled: false,
				},
			},
		)

		// ---------------------------------------------------------------------
		// 3. POST /v1/workspaces/invitations/:token/accept - Aceptar invitación
		// ---------------------------------------------------------------------
		.post(
			"/invitations/:token/accept",
			async ({ params, auth, status }) => {
				const result = await acceptWorkspaceInvitationHandler({
					command: {
						token: params.token,
						userId: auth.userId,
					},
					invitationRepository: deps.workspaceInvitationRepository,
					memberRepository: deps.memberRepository,
					userRepository: deps.userRepository,
					unitOfWork: deps.unitOfWork,
				});

				if (result.isFailure) {
					return status(result.error.statusCode, { ...result.error });
				}

				return status("OK");
			},
			{
				params: t.Object({
					token: invitationTokenSchema,
				}),
				workspaceAuth: {
					enabled: false,
				},
			},
		)

		// ---------------------------------------------------------------------
		// 4. POST /v1/workspaces/invitations/:token/reject - Rechazar invitación
		// ---------------------------------------------------------------------
		.post(
			"/invitations/:token/reject",
			async ({ params, auth, status }) => {
				const result = await rejectWorkspaceInvitationHandler({
					command: {
						token: params.token,
						userId: auth.userId,
					},
					invitationRepository: deps.workspaceInvitationRepository,
					userRepository: deps.userRepository,
				});

				if (result.isFailure) {
					return status(result.error.statusCode, { ...result.error });
				}

				return status("OK");
			},
			{
				params: t.Object({
					token: invitationTokenSchema,
				}),
				workspaceAuth: {
					enabled: false,
				},
			},
		)

		// ---------------------------------------------------------------------
		// 4b. GET /v1/workspaces/invitations/:token - Detalle de invitación
		// ---------------------------------------------------------------------
		.get(
			"/invitations/:token",
			async ({ params, auth, status }) => {
				const result = await getWorkspaceInvitationHandler({
					query: {
						userId: auth.userId,
						token: params.token,
					},
					invitationRepository: deps.workspaceInvitationRepository,
					userRepository: deps.userRepository,
					workspaceRepository: deps.workspaceRepository,
					publicAssetStorage: deps.publicAssetStorage,
				});

				if (result.isFailure) {
					return status(result.error.statusCode, { ...result.error });
				}

				return status("OK", result.value);
			},
			{
				params: t.Object({
					token: invitationTokenSchema,
				}),
				workspaceAuth: {
					enabled: false,
				},
			},
		)

		// ---------------------------------------------------------------------
		// 5. GET /v1/workspaces/:workspaceId - Resumen de Workspace
		// ---------------------------------------------------------------------
		.get(
			"/:workspaceId",
			async ({ params, auth, status }) => {
				const result = await getWorkspaceSummaryHandler({
					query: {
						userId: auth.userId,
						workspaceId: params.workspaceId,
					},
					db: deps.db,
					publicAssetStorage: deps.publicAssetStorage,
				});

				if (result.isFailure) {
					return status(result.error.statusCode, { ...result.error });
				}

				return status("OK", result.value);
			},
			{
				params: t.Object({
					workspaceId: workspaceIdSchema,
				}),
				workspaceAuth: {
					requiredRoles: [...WORKSPACE_ROLES_ARRAY],
				},
			},
		)

		// ---------------------------------------------------------------------
		// 5b. GET /v1/workspaces/:workspaceId/settings - Configuración del workspace
		// ---------------------------------------------------------------------
		.get(
			"/:workspaceId/settings",
			async ({ params, status }) => {
				const result = await getWorkspaceSettingsHandler({
					query: {
						workspaceId: params.workspaceId,
					},
					workspaceRepository: deps.workspaceRepository,
					publicAssetStorage: deps.publicAssetStorage,
				});

				if (result.isFailure) {
					return status(result.error.statusCode, { ...result.error });
				}

				return status("OK", result.value);
			},
			{
				params: t.Object({
					workspaceId: workspaceIdSchema,
				}),
				workspaceAuth: {
					requiredRoles: [...OWNER_ADMIN_ROLES],
				},
			},
		)

		// ---------------------------------------------------------------------
		// 5c. PATCH /v1/workspaces/:workspaceId - Actualizar datos del workspace
		// ---------------------------------------------------------------------
		.patch(
			"/:workspaceId",
			async ({ params, body, status }) => {
				const result = await updateWorkspaceHandler({
					command: {
						workspaceId: params.workspaceId,
						workspaceName: body.workspaceName,
						companyDetails: body.companyDetails,
					},
					workspaceRepository: deps.workspaceRepository,
				});

				if (result.isFailure) {
					return status(result.error.statusCode, { ...result.error });
				}

				return status("OK");
			},
			{
				params: t.Object({
					workspaceId: workspaceIdSchema,
				}),
				body: updateWorkspaceBodySchema,
				workspaceAuth: {
					requiredRoles: [...OWNER_ADMIN_ROLES],
				},
			},
		)

		// ---------------------------------------------------------------------
		// 6. POST /v1/workspaces/:workspaceId/logo/upload-url - Pedir URL de subida
		// ---------------------------------------------------------------------
		.post(
			"/:workspaceId/logo/upload-url",
			async ({ params, body, status }) => {
				const result = await LogoUploadUrlHandler(
					{
						workspaceId: params.workspaceId,
						mimeType: body.mimeType,
						fileExtension: body.fileExtension,
					},
					deps.publicAssetStorage,
					deps.workspaceRepository,
				);

				if (result.isFailure) {
					return status(result.error.statusCode, { ...result.error });
				}

				return status("OK", result.value);
			},
			{
				params: t.Object({
					workspaceId: workspaceIdSchema,
				}),
				body: logoUploadUrlBodySchema,
				workspaceAuth: {
					requiredRoles: [...OWNER_ADMIN_ROLES],
				},
			},
		)

		// ---------------------------------------------------------------------
		// 7. POST /v1/workspaces/:workspaceId/logo/confirm - Confirmar Carga
		// ---------------------------------------------------------------------
		.post(
			"/:workspaceId/logo/confirm",
			async ({ params, body, status }) => {
				const result = await confirmLogoUploadHandler({
					command: {
						workspaceId: params.workspaceId,
						fileKey: body.fileKey,
					},
					workspaceRepository: deps.workspaceRepository,
					publicAssetStorage: deps.publicAssetStorage,
				});

				if (result.isFailure) {
					return status(result.error.statusCode, { ...result.error });
				}

				return status("OK");
			},
			{
				params: t.Object({
					workspaceId: workspaceIdSchema,
				}),
				body: confirmLogoUploadBodySchema,
				workspaceAuth: {
					requiredRoles: [...OWNER_ADMIN_ROLES],
				},
			},
		)

		// ---------------------------------------------------------------------
		// 7b. POST /v1/workspaces/:workspaceId/logo/update-url - Pedir URL de actualización
		// ---------------------------------------------------------------------
		.post(
			"/:workspaceId/logo/update-url",
			async ({ params, body, status }) => {
				const result = await LogoUpdateUrlHandler(
					{
						workspaceId: params.workspaceId,
						mimeType: body.mimeType,
						fileExtension: body.fileExtension,
					},
					deps.publicAssetStorage,
					deps.workspaceRepository,
				);

				if (result.isFailure) {
					return status(result.error.statusCode, { ...result.error });
				}

				return status("OK", result.value);
			},
			{
				params: t.Object({
					workspaceId: workspaceIdSchema,
				}),
				body: logoUploadUrlBodySchema,
				workspaceAuth: {
					requiredRoles: [...OWNER_ADMIN_ROLES],
				},
			},
		)

		// ---------------------------------------------------------------------
		// 7c. PATCH /v1/workspaces/:workspaceId/logo - Actualizar logo
		// ---------------------------------------------------------------------
		.patch(
			"/:workspaceId/logo",
			async ({ params, body, status }) => {
				const result = await updateWorkspaceLogoHandler({
					command: {
						workspaceId: params.workspaceId,
						fileKey: body.fileKey,
					},
					workspaceRepository: deps.workspaceRepository,
					publicAssetStorage: deps.publicAssetStorage,
				});

				if (result.isFailure) {
					return status(result.error.statusCode, { ...result.error });
				}

				return status("OK");
			},
			{
				params: t.Object({
					workspaceId: workspaceIdSchema,
				}),
				body: confirmLogoUploadBodySchema,
				workspaceAuth: {
					requiredRoles: [...OWNER_ADMIN_ROLES],
				},
			},
		)

		// ---------------------------------------------------------------------
		// 8. POST /v1/workspaces/:workspaceId/invitations - Invitar usuario
		// ---------------------------------------------------------------------
		.post(
			"/:workspaceId/invitations",
			async ({ params, auth, body, status }) => {
				const result = await inviteUserToWorkspaceHandler({
					command: {
						inviterId: auth.userId,
						workspaceId: params.workspaceId,
						role: body.role,
						email: body.email,
					},
					invitationRepository: deps.workspaceInvitationRepository,
					memberRepository: deps.memberRepository,
					workspaceRepository: deps.workspaceRepository,
					userRepository: deps.userRepository,
					mailService: deps.mailService,
					appUrl: deps.appUrl,
				});

				if (result.isFailure) {
					return status(result.error.statusCode, { ...result.error });
				}

				return status("Created");
			},
			{
				params: t.Object({
					workspaceId: workspaceIdSchema,
				}),
				body: inviteUserToWorkspaceBodySchema,
				workspaceAuth: {
					requiredRoles: [...OWNER_ADMIN_ROLES],
				},
			},
		)

		// ---------------------------------------------------------------------
		// 9. GET /v1/workspaces/:workspaceId/invitations - Listar invitaciones
		// ---------------------------------------------------------------------
		.get(
			"/:workspaceId/invitations",
			async ({ params, query, auth, status }) => {
				const result = await getPaginatedWorkspaceInvitations({
					query: {
						workspaceId: params.workspaceId,
						requesterUserId: auth.userId,
						paginationRequest: {
							limit: query.limit ?? 20,
							cursor: query.cursor,
							orderBy: (query.orderBy ??
								"createdAt") as WorkspaceInvitationOrderBy,
							direction: query.direction ?? "desc",
						},
					},
					repository: deps.workspaceInvitationRepository,
					authorization: deps.workspaceAuthorization,
				});

				if (result.isFailure) {
					return status(result.error.statusCode, { ...result.error });
				}

				return status("OK", result.value);
			},
			{
				params: t.Object({
					workspaceId: workspaceIdSchema,
				}),
				query: listWorkspaceInvitationsQuerySchema,
				workspaceAuth: {
					requiredRoles: [...OWNER_ADMIN_ROLES],
				},
			},
		)

		// ---------------------------------------------------------------------
		// 10. GET /v1/workspaces/:workspaceId/members - Listar miembros
		// ---------------------------------------------------------------------
		.get(
			"/:workspaceId/members",
			async ({ params, query, auth, status }) => {
				const result = await getPaginatedWorkspaceMembers({
					query: {
						workspaceId: params.workspaceId,
						requesterUserId: auth.userId,
						paginationRequest: {
							limit: query.limit ?? 20,
							cursor: query.cursor,
							orderBy: (query.orderBy ?? "joinedAt") as WorkspaceMemberOrderBy,
							direction: query.direction ?? "desc",
							search: query.search,
						},
					},
					repository: deps.memberRepository,
					authorization: deps.workspaceAuthorization,
				});

				if (result.isFailure) {
					return status(result.error.statusCode, { ...result.error });
				}

				return status("OK", result.value);
			},
			{
				params: t.Object({
					workspaceId: workspaceIdSchema,
				}),
				query: listWorkspaceMembersQuerySchema,
				workspaceAuth: {
					requiredRoles: [...WORKSPACE_ROLES_ARRAY],
				},
			},
		)

		// ---------------------------------------------------------------------
		// 11. PATCH /v1/workspaces/:workspaceId/invitations/:tokenHash - Cancelar invitación
		// ---------------------------------------------------------------------
		.patch(
			"/:workspaceId/invitations/:tokenHash",
			async ({ params, status }) => {
				const result = await cancelWorkspaceInvitationHandler({
					command: {
						workspaceId: params.workspaceId,
						invitationTokenHash: params.tokenHash,
					},
					workspaceInvitationRepository: deps.workspaceInvitationRepository,
					mailService: deps.mailService,
				});

				if (result.isFailure) {
					return status(result.error.statusCode, { ...result.error });
				}

				return status("OK");
			},
			{
				params: t.Object({
					workspaceId: workspaceIdSchema,
					tokenHash: invitationTokenHashSchema,
				}),
				workspaceAuth: {
					requiredRoles: [...OWNER_ADMIN_ROLES],
				},
			},
		)

		// ---------------------------------------------------------------------
		// 12. PATCH /v1/workspaces/:workspaceId/members/:memberId - Cambiar rol
		// ---------------------------------------------------------------------
		.patch(
			"/:workspaceId/members/:memberId",
			async ({ params, body, auth, status }) => {
				const result = await updateWorkspaceMemberRoleHandler({
					command: {
						workspaceId: params.workspaceId,
						targetUserId: params.memberId,
						newRole: body.role,
					},
					workspaceMemberRepository: deps.memberRepository,
				});

				if (result.isFailure) {
					return status(result.error.statusCode, { ...result.error });
				}

				await publishMemberRoleChanged(
					deps.realtimePublisher,
					params.workspaceId,
					{
						userId: params.memberId,
						role: body.role,
						actorUserId: auth.userId,
					},
				);

				return status("OK");
			},
			{
				params: t.Object({
					workspaceId: workspaceIdSchema,
					memberId: workspaceIdSchema,
				}),
				body: updateWorkspaceMemberRoleBodySchema,
				workspaceAuth: {
					requiredRoles: [...OWNER_ADMIN_ROLES],
				},
			},
		)

		// ---------------------------------------------------------------------
		// 13. DELETE /v1/workspaces/:workspaceId/members/:memberId - Eliminar miembro
		// ---------------------------------------------------------------------
		.delete(
			"/:workspaceId/members/:memberId",
			async ({ params, auth, status }) => {
				const result = await removeWorkspaceMemberHandler({
					command: {
						workspaceId: params.workspaceId,
						requesterUserId: auth.userId,
						targetUserId: params.memberId,
					},
					workspaceMemberRepository: deps.memberRepository,
				});

				if (result.isFailure) {
					return status(result.error.statusCode, { ...result.error });
				}

				await publishMemberRemoved(deps.realtimePublisher, params.workspaceId, {
					userId: result.value.memberId,
					actorUserId: auth.userId,
				});
				deps.realtimeConnections.closeUser(
					params.workspaceId,
					result.value.memberId,
				);

				return status("OK", result.value);
			},
			{
				params: t.Object({
					workspaceId: workspaceIdSchema,
					memberId: workspaceIdSchema,
				}),
				workspaceAuth: {
					requiredRoles: [...OWNER_ADMIN_ROLES],
				},
			},
		);
