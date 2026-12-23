import type { WorkspaceRole } from "./workspace-role";

export type WorkspacePermissions = {
	canCreateOrders: boolean;
	canCreateClients: boolean;
	canChangeOrderStatus: boolean;
	canInviteMembers: boolean;
	canManageTeam: boolean;
	canManageClientContacts: boolean;
	canManageWorkspace: boolean;
	canDeleteWorkspace: boolean;
};

export function getWorkspacePermissions(
	role: WorkspaceRole,
): WorkspacePermissions {
	switch (role) {
		case "owner":
			return {
				canCreateOrders: true,
				canCreateClients: true,
				canChangeOrderStatus: true,
				canInviteMembers: true,
				canManageTeam: true,
				canManageClientContacts: true,
				canManageWorkspace: true,
				canDeleteWorkspace: true,
			};

		case "admin":
			return {
				canCreateOrders: true,
				canCreateClients: true,
				canChangeOrderStatus: true,
				canInviteMembers: true,
				canManageTeam: true,
				canManageClientContacts: true,
				canManageWorkspace: true,
				canDeleteWorkspace: false,
			};

		case "technician":
			return {
				canCreateOrders: true,
				canCreateClients: true,
				canChangeOrderStatus: true,
				canInviteMembers: false,
				canManageTeam: false,
				canManageClientContacts: true,
				canManageWorkspace: false,
				canDeleteWorkspace: false,
			};

		case "viewer":
			return {
				canCreateOrders: false,
				canCreateClients: false,
				canChangeOrderStatus: false,
				canInviteMembers: false,
				canManageTeam: false,
				canManageClientContacts: false,
				canManageWorkspace: false,
				canDeleteWorkspace: false,
			};
	}
}
