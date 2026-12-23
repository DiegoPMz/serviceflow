import { Result, Updated } from "@serviceflow/backend/shared/result";
import { PHONE_REGEX } from "@serviceflow/schemas";
import { ulid } from "ulidx";
import { workspaceErrors } from "./workspace.errors";

export { PHONE_REGEX };

export interface CreateWorkspaceData {
	name: string;
	ownerId: string;
	workspaceCompany: WorkspaceCompany;
}

export const PREFIX_REGEX: RegExp = /^[A-Z]{4}$/;
export const EMAIL_REGEX: RegExp = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface UpdateWorkspaceDetailsData {
	name: string;
	companyDetails: {
		name: string;
		phone: string;
		email: string;
		address: string;
	};
}

export class Workspace {
	private constructor(
		public readonly id: string,
		public name: string,
		public readonly createdAt: Date,
		public updatedAt: Date,

		private _orderCount: number,
		public readonly prefix: string,

		public readonly ownerId: string,

		public company: WorkspaceCompany,
	) {}

	get orderCount(): number {
		return this._orderCount;
	}

	increaseCount() {
		this._orderCount += 1;
	}

	static reconstitute(data: {
		id: string;
		name: string;
		createdAt: Date;
		updatedAt: Date;
		orderCount: number;
		prefix: string;
		ownerId: string;
		workspaceCompany: WorkspaceCompany;
	}): Workspace {
		return new Workspace(
			data.id,
			data.name,
			data.createdAt,
			data.updatedAt,
			data.orderCount,
			data.prefix,
			data.ownerId,
			data.workspaceCompany,
		);
	}

	static create(data: CreateWorkspaceData): Result<Workspace> {
		if (!data.name || data.name.trim().length < 1) {
			return Result.failure(workspaceErrors.WORKSPACE_NAME_REQUIRED);
		}

		if (data.name.trim().length > 250) {
			return Result.failure(workspaceErrors.WORKSPACE_NAME_TOO_LONG);
		}

		if (!data.ownerId) {
			return Result.failure(workspaceErrors.WORKSPACE_OWNER_REQUIRED);
		}

		const now = new Date();
		return Result.success(
			new Workspace(
				ulid(),
				data.name.trim(),
				now,
				now,
				0,
				Workspace.generatePrefix(),
				data.ownerId,
				data.workspaceCompany,
			),
		);
	}

	private static generatePrefix(): string {
		const length = 4;
		const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
		const randomValues = crypto.getRandomValues(new Uint8Array(length));

		let result = "";

		for (let i = 0; i < length; i++) {
			result += chars[randomValues[i]! % chars.length];
		}
		return result;
	}

	setInitialLogoKey(key: string): Result<Updated> {
		if (this.company.logoKey !== null) {
			return Result.failure(workspaceErrors.LOGO_ALREADY_EXISTS);
		}

		return this.applyLogoKey(key);
	}

	updateLogoKey(key: string): Result<Updated> {
		if (this.company.logoKey === null) {
			return Result.failure(workspaceErrors.LOGO_NOT_REGISTERED);
		}

		return this.applyLogoKey(key);
	}

	private applyLogoKey(key: string): Result<Updated> {
		this.company.logoKey = key;
		this.updatedAt = new Date();

		return Updated.toResult();
	}

	updateDetails(data: UpdateWorkspaceDetailsData): Result<Updated> {
		if (!data.name || data.name.trim().length < 1) {
			return Result.failure(workspaceErrors.WORKSPACE_NAME_REQUIRED);
		}

		if (data.name.trim().length > 250) {
			return Result.failure(workspaceErrors.WORKSPACE_NAME_TOO_LONG);
		}

		const companyResult = WorkspaceCompany.create(
			data.companyDetails,
			this.company.logoKey,
		);

		if (companyResult.isFailure) {
			return Result.failure(companyResult.error);
		}

		this.name = data.name.trim();
		this.company = companyResult.value;
		this.updatedAt = new Date();

		return Updated.toResult();
	}
}

export class WorkspaceCompany {
	private constructor(
		public readonly name: string,
		public readonly phone: string,
		public readonly email: string,
		public readonly address: string,
		public logoKey: string | null,
	) {}

	static create(
		data: {
			name: string;
			phone: string;
			email: string;
			address: string;
		},
		logoKey: string | null = null,
	): Result<WorkspaceCompany> {
		if (!data.name || data.name.trim().length === 0) {
			return Result.failure(workspaceErrors.WORKSPACE_COMPANY_NAME_REQUIRED);
		}

		if (data.name.trim().length > 250) {
			return Result.failure(workspaceErrors.WORKSPACE_COMPANY_NAME_TOO_LONG);
		}

		if (!data.phone || data.phone.trim().length === 0) {
			return Result.failure(workspaceErrors.WORKSPACE_COMPANY_PHONE_REQUIRED);
		}

		if (!PHONE_REGEX.test(data.phone.trim())) {
			return Result.failure(workspaceErrors.WORKSPACE_COMPANY_PHONE_INVALID);
		}

		if (!data.email || data.email.trim().length === 0) {
			return Result.failure(workspaceErrors.WORKSPACE_COMPANY_EMAIL_REQUIRED);
		}

		if (!EMAIL_REGEX.test(data.email.trim())) {
			return Result.failure(workspaceErrors.WORKSPACE_COMPANY_EMAIL_INVALID);
		}

		if (!data.address || data.address.trim().length === 0) {
			return Result.failure(workspaceErrors.WORKSPACE_COMPANY_ADDRESS_REQUIRED);
		}

		if (data.address.trim().length > 255) {
			return Result.failure(workspaceErrors.WORKSPACE_COMPANY_ADDRESS_TOO_LONG);
		}

		return Result.success(
			new WorkspaceCompany(
				data.name.trim(),
				data.phone.trim(),
				data.email.toLowerCase().trim(),
				data.address.trim(),
				logoKey,
			),
		);
	}
}
