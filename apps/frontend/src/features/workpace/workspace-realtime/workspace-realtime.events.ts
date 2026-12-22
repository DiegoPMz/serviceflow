import * as v from "valibot";

const MemberRoleChangedMessageSchema = v.object({
	event: v.literal("MEMBER_ROLE_CHANGED"),
	data: v.object({
		userId: v.string(),
		role: v.picklist(["admin", "technician", "viewer"]),
		actorUserId: v.string(),
	}),
});

const MemberRemovedMessageSchema = v.object({
	event: v.literal("MEMBER_REMOVED"),
	data: v.object({
		userId: v.string(),
		actorUserId: v.string(),
	}),
});

const WorkspaceRealtimeMessageSchema = v.variant("event", [
	MemberRoleChangedMessageSchema,
	MemberRemovedMessageSchema,
]);

export type WorkspaceRealtimeMessage = v.InferOutput<
	typeof WorkspaceRealtimeMessageSchema
>;

export function parseWorkspaceRealtimeMessage(
	raw: string,
): WorkspaceRealtimeMessage | null {
	let payload: unknown;

	try {
		payload = JSON.parse(raw);
	} catch {
		return null;
	}

	const result = v.safeParse(WorkspaceRealtimeMessageSchema, payload);
	return result.success ? result.output : null;
}
