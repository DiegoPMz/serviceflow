import { Result } from "@serviceflow/backend/shared/result";
import { ClientErrors } from "../client/common/client.errors";
import type { ClientRepository } from "../client/common/client-repository";
import { ClientContact } from "./common/client-contact.model";
import type { ClientContactRepository } from "./common/client-contact-repository";

export interface CreateClientContactCommand {
	workspaceId: string;
	clientId: string;
	name: string;
	email: string | null;
	phoneNumber: string | null;
}

interface CreateClientContactProps {
	command: CreateClientContactCommand;
	clientRepository: ClientRepository;
	clientContactRepository: ClientContactRepository;
}

export const createClientContactHandler = async ({
	command,
	clientRepository,
	clientContactRepository,
}: CreateClientContactProps): Promise<Result<string>> => {
	const client = await clientRepository.getByIds(
		command.clientId,
		command.workspaceId,
	);

	if (!client) {
		return Result.failure(ClientErrors.CLIENT_NOT_FOUND);
	}

	const contactResult = ClientContact.create({
		clientId: client.id,
		name: command.name,
		email: command.email,
		phoneNumber: command.phoneNumber,
	});

	if (contactResult.isFailure) {
		return Result.failure(contactResult.error);
	}

	const contact = contactResult.value;

	await clientContactRepository.save(contact);

	return Result.success(contact.id);
};
