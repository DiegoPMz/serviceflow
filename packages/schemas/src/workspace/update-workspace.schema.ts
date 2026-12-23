import { type Static, Type } from "@sinclair/typebox";
import {
	companyAddressSchema,
	companyEmailSchema,
	companyNameSchema,
	companyPhoneSchema,
	workspaceNameSchema,
} from "./workspace.primitives";

export const updateWorkspaceBodySchema = Type.Object({
	workspaceName: workspaceNameSchema,
	companyDetails: Type.Object({
		name: companyNameSchema,
		phone: companyPhoneSchema,
		email: companyEmailSchema,
		address: companyAddressSchema,
	}),
});

export type UpdateWorkspaceRequest = Static<typeof updateWorkspaceBodySchema>;
