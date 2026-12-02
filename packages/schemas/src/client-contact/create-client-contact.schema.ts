import { type Static, Type } from "@sinclair/typebox";
import {
	clientContactEmailSchema,
	clientContactNameSchema,
	clientContactPhoneNumberSchema,
} from "./client-contact.primitives";

export const createClientContactBodySchema = Type.Object({
	name: clientContactNameSchema,
	email: Type.Optional(Type.Union([clientContactEmailSchema, Type.Null()])),
	phoneNumber: Type.Optional(
		Type.Union([clientContactPhoneNumberSchema, Type.Null()]),
	),
});

export type CreateClientContactRequest = Static<
	typeof createClientContactBodySchema
>;
