import { Result, Updated } from "@serviceflow/backend/shared/result";
import { ClientContactErrors } from "./common/client-contact.errors";
import type { ClientContactRepository } from "./common/client-contact-repository";

interface DeactivateClientContactCommand {
	workspaceId: string;
	clientId: string;
	contactId: string;
}

interface DeactivateClientContactProps {
	command: DeactivateClientContactCommand;
	repository: ClientContactRepository;
}

export const deactivateClientContactHandler = async ({
	command,
	repository,
}: DeactivateClientContactProps): Promise<Result<Updated>> => {
	const contact = await repository.getByIds(
		command.contactId,
		command.clientId,
		command.workspaceId,
	);

	if (!contact) {
		return Result.failure(ClientContactErrors.CLIENT_CONTACT_NOT_FOUND);
	}

	const deactivateResult = contact.deactivate();

	if (deactivateResult.isFailure) {
		return Result.failure(deactivateResult.error);
	}

	await repository.update(contact);
	return Updated.toResult();
};
