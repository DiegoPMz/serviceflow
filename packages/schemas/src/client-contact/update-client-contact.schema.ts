import { type Static, Type } from "@sinclair/typebox";
import {
	clientContactEmailSchema,
	clientContactNameSchema,
	clientContactPhoneNumberSchema,
} from "./client-contact.primitives";

export const updateClientContactBodySchema = Type.Object({
	name: Type.Optional(clientContactNameSchema),
	email: Type.Optional(Type.Union([clientContactEmailSchema, Type.Null()])),
	phoneNumber: Type.Optional(
		Type.Union([clientContactPhoneNumberSchema, Type.Null()]),
	),
});

export type UpdateClientContactRequest = Static<
	typeof updateClientContactBodySchema
>;
