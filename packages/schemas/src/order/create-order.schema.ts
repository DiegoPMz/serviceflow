import { type Static, Type } from "@sinclair/typebox";
import {
	orderClientContactIdSchema,
	orderClientIdSchema,
	orderComponentItemSchema,
	orderDeviceIdSchema,
	orderObservationsSchema,
	orderServiceTypeSchema,
} from "./order.primitives";

export const createOrderBodySchema = Type.Object({
	clientId: orderClientIdSchema,
	deviceId: orderDeviceIdSchema,
	clientContactId: Type.Optional(
		Type.Union([orderClientContactIdSchema, Type.Null()]),
	),
	serviceType: orderServiceTypeSchema,
	observations: orderObservationsSchema,
	components: Type.Array(orderComponentItemSchema),
});

export type CreateOrderRequest = Static<typeof createOrderBodySchema>;
