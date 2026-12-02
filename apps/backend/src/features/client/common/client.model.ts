import { Result } from "@serviceflow/backend/shared/result";
import { PHONE_REGEX } from "@serviceflow/schemas";
import { ulid } from "ulidx";
import { ClientErrors } from "./client.errors";

export { PHONE_REGEX };

export const EMAIL_REGEX: RegExp = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type CreateClient = Omit<Client, "id" | "createdAt" | "updatedAt">;

export class Client {
	private constructor(
		public readonly id: string,
		public readonly name: string,
		public readonly email: string | null,
		public readonly phoneNumber: string | null,
		public readonly workspaceId: string,
		public readonly location: string,
		public readonly createdAt: Date,
		public readonly updatedAt: Date,
	) {}

	static create({
		email,
		name,
		phoneNumber,
		workspaceId,
		location,
	}: CreateClient): Result<Client> {
		if (!name || name.trim().length < 1) {
			return Result.failure(ClientErrors.CLIENT_NAME_REQUIRED);
		}

		if (name.trim().length > 150) {
			return Result.failure(ClientErrors.CLIENT_NAME_TOO_LONG);
		}

		const normalizedEmail = email?.trim() ?? "";

		if (normalizedEmail.length > 0) {
			if (normalizedEmail.length > 200) {
				return Result.failure(ClientErrors.CLIENT_EMAIL_TOO_LONG);
			}

			if (!EMAIL_REGEX.test(normalizedEmail)) {
				return Result.failure(ClientErrors.CLIENT_EMAIL_INVALID);
			}
		}

		const normalizedPhone = phoneNumber?.trim() ?? "";

		if (normalizedPhone.length > 0) {
			if (normalizedPhone.length > 20) {
				return Result.failure(ClientErrors.CLIENT_PHONE_TOO_LONG);
			}

			if (!PHONE_REGEX.test(normalizedPhone)) {
				return Result.failure(ClientErrors.CLIENT_PHONE_INVALID);
			}
		}

		if (!workspaceId || workspaceId.trim().length < 1) {
			return Result.failure(ClientErrors.CLIENT_WORKSPACE_ID_REQUIRED);
		}

		if (!location || location.trim().length < 1) {
			return Result.failure(ClientErrors.CLIENT_LOCATION_REQUIRED);
		}

		const now = new Date();

		return Result.success(
			new this(
				ulid(),
				name.trim(),
				normalizedEmail.length > 0 ? normalizedEmail : null,
				normalizedPhone.length > 0 ? normalizedPhone : null,
				workspaceId,
				location.trim(),
				now,
				now,
			),
		);
	}
}
