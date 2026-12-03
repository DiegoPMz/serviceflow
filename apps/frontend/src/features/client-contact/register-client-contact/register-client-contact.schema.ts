import * as v from "valibot";
import {
	ClientContactNameSchema,
	OptionalClientContactEmailSchema,
	OptionalClientContactPhoneSchema,
} from "../common/client-contact.schemas";

export {
	ClientContactEmailSchema,
	ClientContactNameSchema,
	OptionalClientContactEmailSchema,
	OptionalClientContactPhoneSchema,
} from "../common/client-contact.schemas";

export const CreateClientContactSchema = v.object({
	name: ClientContactNameSchema,
	email: OptionalClientContactEmailSchema,
	phoneNumber: OptionalClientContactPhoneSchema,
});

export type CreateClientContactInput = v.InferInput<
	typeof CreateClientContactSchema
>;
