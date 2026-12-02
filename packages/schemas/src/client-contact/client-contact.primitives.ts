import { Type } from "@sinclair/typebox";
import {
	clientEmailSchema,
	clientPhoneNumberSchema,
} from "../client/client.primitives";

// IDs
export const clientContactIdSchema = Type.String({
	minLength: 26,
	maxLength: 26,
});

// Client Contact
export const clientContactNameSchema = Type.String({
	minLength: 1,
	maxLength: 150,
});
export const clientContactEmailSchema = clientEmailSchema;
export const clientContactPhoneNumberSchema = clientPhoneNumberSchema;
