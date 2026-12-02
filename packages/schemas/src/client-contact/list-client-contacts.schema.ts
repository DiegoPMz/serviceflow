import type { Static } from "@sinclair/typebox";
import { paginationRequestSchema } from "../shared/pagination.schema";

export const listClientContactsQuerySchema = paginationRequestSchema({
	orderBy: ["name", "createdAt", "id"] as const,
	defaultLimit: 20,
	defaultDirection: "asc",
});

export type ListClientContactsQuery = Static<
	typeof listClientContactsQuerySchema
>;
