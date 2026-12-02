import type { Pagination } from "@serviceflow/backend/shared/pagination";
import type { SortDirection } from "@serviceflow/backend/shared/pagination/types";
import type {
	ClientContactCursor,
	ClientContactOrderBy,
} from "../paginated-client-contacts";
import type { ClientContact } from "./client-contact.model";
import type { ClientContactReadModel } from "./client-contact.read-model";

export interface ClientContactRepository {
	save: (model: ClientContact) => Promise<void>;
	update: (model: ClientContact) => Promise<void>;
	getByIds: (
		contactId: string,
		clientId: string,
		workspaceId: string,
	) => Promise<ClientContact | null>;
	getAllPaginated(params: {
		limit: number;
		cursor?: ClientContactCursor;
		orderBy: ClientContactOrderBy;
		direction: SortDirection;
		search?: string;
		clientId: string;
		workspaceId: string;
	}): Promise<Pagination<ClientContactReadModel>>;
}
