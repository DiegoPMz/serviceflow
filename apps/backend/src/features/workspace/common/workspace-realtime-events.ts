import type { RealtimePublisher } from "@serviceflow/backend/shared/realtime/realtime-publisher";
import type { WorkspaceRole } from "./workspace-member.model";

export interface MemberRoleChangedEventData {
	userId: string;
	role: WorkspaceRole;
	actorUserId: string;
}

export interface MemberRemovedEventData {
	userId: string;
	actorUserId: string;
}

/**
 * Publica un evento de membresía sin romper la respuesta HTTP si el canal de
 * tiempo real falla: la escritura en base de datos ya fue confirmada.
 */
const publishSafely = async (
	publisher: RealtimePublisher,
	event: "MEMBER_ROLE_CHANGED" | "MEMBER_REMOVED",
	workspaceId: string,
	data: MemberRoleChangedEventData | MemberRemovedEventData,
) => {
	try {
		await publisher.publish({
			topic: `workspace:${workspaceId}`,
			event,
			data,
		});
	} catch (error) {
		console.error(
			`[Realtime] No se pudo publicar ${event} para workspace:${workspaceId}`,
			error,
		);
	}
};

export const publishMemberRoleChanged = (
	publisher: RealtimePublisher,
	workspaceId: string,
	data: MemberRoleChangedEventData,
) => publishSafely(publisher, "MEMBER_ROLE_CHANGED", workspaceId, data);

export const publishMemberRemoved = (
	publisher: RealtimePublisher,
	workspaceId: string,
	data: MemberRemovedEventData,
) => publishSafely(publisher, "MEMBER_REMOVED", workspaceId, data);
