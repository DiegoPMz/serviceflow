import { type Static, Type } from "@sinclair/typebox";
import {
	clientEmailSchema,
	clientLocationSchema,
	clientNameSchema,
	clientPhoneNumberSchema,
} from "./client.primitives";

export const registerClientBodySchema = Type.Object({
	name: clientNameSchema,
	email: Type.Optional(Type.Union([clientEmailSchema, Type.Null()])),
	phoneNumber: Type.Optional(
		Type.Union([clientPhoneNumberSchema, Type.Null()]),
	),
	location: clientLocationSchema,
});

export type RegisterClientRequest = Static<typeof registerClientBodySchema>;
