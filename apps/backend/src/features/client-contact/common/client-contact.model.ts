import { Result, Updated } from "@serviceflow/backend/shared/result";
import { PHONE_REGEX } from "@serviceflow/schemas";
import { ulid } from "ulidx";
import { EMAIL_REGEX } from "../../client/common/client.model";
import { ClientContactErrors } from "./client-contact.errors";

interface CreateClientContact {
	clientId: string;
	name: string;
	email: string | null;
	phoneNumber: string | null;
}

interface UpdateClientContact {
	name?: string;
	email?: string | null;
	phoneNumber?: string | null;
}

interface ReconstituteClientContact {
	id: string;
	clientId: string;
	name: string;
	email: string | null;
	phoneNumber: string | null;
	deactivatedAt: Date | null;
	createdAt: Date;
	updatedAt: Date;
}

const normalizeName = (name: string): Result<string> => {
	if (!name || name.trim().length < 1) {
		return Result.failure(ClientContactErrors.CLIENT_CONTACT_NAME_REQUIRED);
	}

	if (name.trim().length > 150) {
		return Result.failure(ClientContactErrors.CLIENT_CONTACT_NAME_TOO_LONG);
	}

	return Result.success(name.trim());
};

const normalizeEmail = (
	email: string | null | undefined,
): Result<string | null> => {
	const value = email?.trim() ?? "";

	if (value.length === 0) return Result.success(null);

	if (value.length > 200) {
		return Result.failure(ClientContactErrors.CLIENT_CONTACT_EMAIL_TOO_LONG);
	}

	if (!EMAIL_REGEX.test(value)) {
		return Result.failure(ClientContactErrors.CLIENT_CONTACT_EMAIL_INVALID);
	}

	return Result.success(value);
};

const normalizePhoneNumber = (
	phoneNumber: string | null | undefined,
): Result<string | null> => {
	const value = phoneNumber?.trim() ?? "";

	if (value.length === 0) return Result.success(null);

	if (value.length > 20) {
		return Result.failure(ClientContactErrors.CLIENT_CONTACT_PHONE_TOO_LONG);
	}

	if (!PHONE_REGEX.test(value)) {
		return Result.failure(ClientContactErrors.CLIENT_CONTACT_PHONE_INVALID);
	}

	return Result.success(value);
};

export class ClientContact {
	private constructor(
		public readonly id: string,
		public readonly clientId: string,
		private _name: string,
		private _email: string | null,
		private _phoneNumber: string | null,
		private _deactivatedAt: Date | null,
		public readonly createdAt: Date,
		private _updatedAt: Date,
	) {}

	get name(): string {
		return this._name;
	}

	get email(): string | null {
		return this._email;
	}

	get phoneNumber(): string | null {
		return this._phoneNumber;
	}

	get deactivatedAt(): Date | null {
		return this._deactivatedAt;
	}

	get updatedAt(): Date {
		return this._updatedAt;
	}

	get isActive(): boolean {
		return this._deactivatedAt === null;
	}

	static create(data: CreateClientContact): Result<ClientContact> {
		if (!data.clientId || data.clientId.trim().length < 1) {
			return Result.failure(
				ClientContactErrors.CLIENT_CONTACT_CLIENT_ID_REQUIRED,
			);
		}

		const nameResult = normalizeName(data.name);

		if (nameResult.isFailure) {
			return Result.failure(nameResult.error);
		}

		const emailResult = normalizeEmail(data.email);

		if (emailResult.isFailure) {
			return Result.failure(emailResult.error);
		}

		const phoneResult = normalizePhoneNumber(data.phoneNumber);

		if (phoneResult.isFailure) {
			return Result.failure(phoneResult.error);
		}

		const now = new Date();

		return Result.success(
			new this(
				ulid(),
				data.clientId.trim(),
				nameResult.value,
				emailResult.value,
				phoneResult.value,
				null,
				now,
				now,
			),
		);
	}

	update(data: UpdateClientContact): Result<Updated> {
		if (!this.isActive) {
			return Result.failure(
				ClientContactErrors.CLIENT_CONTACT_ALREADY_DEACTIVATED,
			);
		}

		if (data.name !== undefined) {
			const nameResult = normalizeName(data.name);

			if (nameResult.isFailure) {
				return Result.failure(nameResult.error);
			}

			this._name = nameResult.value;
		}

		if (data.email !== undefined) {
			const emailResult = normalizeEmail(data.email);

			if (emailResult.isFailure) {
				return Result.failure(emailResult.error);
			}

			this._email = emailResult.value;
		}

		if (data.phoneNumber !== undefined) {
			const phoneResult = normalizePhoneNumber(data.phoneNumber);

			if (phoneResult.isFailure) {
				return Result.failure(phoneResult.error);
			}

			this._phoneNumber = phoneResult.value;
		}

		this._updatedAt = new Date();
		return Updated.toResult();
	}

	deactivate(): Result<Updated> {
		if (!this.isActive) {
			return Result.failure(
				ClientContactErrors.CLIENT_CONTACT_ALREADY_DEACTIVATED,
			);
		}

		const now = new Date();
		this._deactivatedAt = now;
		this._updatedAt = now;
		return Updated.toResult();
	}

	static reconstitute(data: ReconstituteClientContact): ClientContact {
		return new this(
			data.id,
			data.clientId,
			data.name,
			data.email,
			data.phoneNumber,
			data.deactivatedAt,
			data.createdAt,
			data.updatedAt,
		);
	}
}
