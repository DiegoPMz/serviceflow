import * as v from "valibot";
import {
	ClientContactNameSchema,
	OptionalClientContactEmailSchema,
	OptionalClientContactPhoneSchema,
} from "../common/client-contact.schemas";

export const UpdateClientContactSchema = v.object({
	name: ClientContactNameSchema,
	email: OptionalClientContactEmailSchema,
	phoneNumber: OptionalClientContactPhoneSchema,
});

export type UpdateClientContactInput = v.InferInput<
	typeof UpdateClientContactSchema
>;
