import {
	Cursor,
	type PaginationCursor,
} from "@serviceflow/backend/shared/pagination";
import type {
	Pagination,
	SortDirection,
} from "@serviceflow/backend/shared/pagination/types";
import { Result } from "@serviceflow/backend/shared/result";
import { ClientErrors } from "../client/common/client.errors";
import type { ClientRepository } from "../client/common/client-repository";
import type { ClientContactReadModel } from "./common/client-contact.read-model";
import type { ClientContactRepository } from "./common/client-contact-repository";

export type ClientContactOrderBy = "name" | "createdAt" | "id";

interface PaginationClientContactRequest {
	limit: number;
	cursor?: string;
	orderBy: ClientContactOrderBy;
	direction: SortDirection;
	search?: string;
}

export type ClientContactCursor = PaginationCursor<
	ClientContactOrderBy,
	string | number
>;

interface PaginatedClientContactsQuery {
	workspaceId: string;
	clientId: string;
	paginationRequest: PaginationClientContactRequest;
}

interface PaginatedClientContactsProps {
	query: PaginatedClientContactsQuery;
	repository: ClientContactRepository;
	clientRepository: ClientRepository;
}

export const paginatedClientContactsHandler = async ({
	query,
	repository,
	clientRepository,
}: PaginatedClientContactsProps): Promise<
	Result<Pagination<ClientContactReadModel>>
> => {
	const client = await clientRepository.getByIds(
		query.clientId,
		query.workspaceId,
	);

	if (!client) {
		return Result.failure(ClientErrors.CLIENT_NOT_FOUND);
	}

	const cursor = Cursor.validate<ClientContactCursor>(query.paginationRequest);

	if (cursor.isFailure) {
		return Result.failure(cursor.error);
	}

	const contacts = await repository.getAllPaginated({
		limit: query.paginationRequest.limit,
		search: query.paginationRequest.search,
		orderBy: query.paginationRequest.orderBy,
		direction: query.paginationRequest.direction,
		cursor: cursor.value ?? undefined,
		clientId: query.clientId,
		workspaceId: query.workspaceId,
	});

	return Result.success(contacts);
};
