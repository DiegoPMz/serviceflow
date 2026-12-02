import { Result } from "@serviceflow/backend/shared/result";
import { ClientContactErrors } from "./common/client-contact.errors";
import {
	type ClientContactReadModel,
	toClientContactReadModel,
} from "./common/client-contact.read-model";
import type { ClientContactRepository } from "./common/client-contact-repository";

interface GetClientContactQuery {
	workspaceId: string;
	clientId: string;
	contactId: string;
}

interface GetClientContactProps {
	query: GetClientContactQuery;
	repository: ClientContactRepository;
}

export const getClientContactHandler = async ({
	query,
	repository,
}: GetClientContactProps): Promise<Result<ClientContactReadModel>> => {
	const contact = await repository.getByIds(
		query.contactId,
		query.clientId,
		query.workspaceId,
	);

	if (!contact) {
		return Result.failure(ClientContactErrors.CLIENT_CONTACT_NOT_FOUND);
	}

	return Result.success(toClientContactReadModel(contact));
};
