import { Result, Updated } from "@serviceflow/backend/shared/result";
import { ClientContactErrors } from "./common/client-contact.errors";
import type { ClientContactRepository } from "./common/client-contact-repository";

export interface UpdateClientContactCommand {
	workspaceId: string;
	clientId: string;
	contactId: string;
	name?: string;
	email?: string | null;
	phoneNumber?: string | null;
}

interface UpdateClientContactProps {
	command: UpdateClientContactCommand;
	repository: ClientContactRepository;
}

export const updateClientContactHandler = async ({
	command,
	repository,
}: UpdateClientContactProps): Promise<Result<Updated>> => {
	const contact = await repository.getByIds(
		command.contactId,
		command.clientId,
		command.workspaceId,
	);

	if (!contact) {
		return Result.failure(ClientContactErrors.CLIENT_CONTACT_NOT_FOUND);
	}

	const updateResult = contact.update({
		name: command.name,
		email: command.email,
		phoneNumber: command.phoneNumber,
	});

	if (updateResult.isFailure) {
		return Result.failure(updateResult.error);
	}

	await repository.update(contact);
	return Updated.toResult();
};
