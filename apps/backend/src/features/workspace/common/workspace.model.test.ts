import { describe, expect, test } from "bun:test";
import { WORKSPACE_ERROR_CODES } from "@serviceflow/error-codes";
import { PREFIX_REGEX, Workspace, WorkspaceCompany } from "./workspace.model";

const ULID_REGEX = /^[0-9A-Z]{26}$/;

const validCompany = (): WorkspaceCompany => {
	return {
		name: "",
		phone: "",
		email: "",
		address: "",
		logoKey: null,
	};
};

describe("Workspace.create", () => {
	test("Should create a workspace with valid name", () => {
		const result = Workspace.create({
			name: "My Workspace",
			ownerId: "owner-id",
			workspaceCompany: validCompany(),
		});

		expect(result.isSuccess).toBe(true);
		expect(result.value.name).toBe("My Workspace");
		expect(ULID_REGEX.test(result.value.id)).toBe(true);
		expect(result.value.createdAt).toBeInstanceOf(Date);
		expect(result.value.updatedAt).toBeInstanceOf(Date);
	});

	test("Should return WORKSPACE_NAME_REQUIRED when name is empty", () => {
		const result = Workspace.create({
			name: "",
			ownerId: "owner-id",
			workspaceCompany: validCompany(),
		});

		expect(result.isFailure).toBe(true);
		expect(result.error.code).toBe(WORKSPACE_ERROR_CODES.NAME_REQUIRED);
	});

	test("Should return WORKSPACE_NAME_REQUIRED when name is whitespace only", () => {
		const result = Workspace.create({
			name: "   ",
			ownerId: "owner-id",
			workspaceCompany: validCompany(),
		});

		expect(result.isFailure).toBe(true);
		expect(result.error.code).toBe(WORKSPACE_ERROR_CODES.NAME_REQUIRED);
	});

	test("Should return WORKSPACE_NAME_TOO_LONG when name exceeds 250 chars", () => {
		const result = Workspace.create({
			name: "a".repeat(251),
			ownerId: "owner-id",
			workspaceCompany: validCompany(),
		});

		expect(result.isFailure).toBe(true);
		expect(result.error.code).toBe(WORKSPACE_ERROR_CODES.NAME_TOO_LONG);
	});

	test("Should succeed when name is exactly 250 chars", () => {
		const result = Workspace.create({
			name: "a".repeat(250),
			ownerId: "owner-id",
			workspaceCompany: validCompany(),
		});

		expect(result.isSuccess).toBe(true);
		expect(result.value.name).toBe("a".repeat(250));
		expect(result.value.name.length).toBe(250);
	});

	test("Should trim leading and trailing whitespace from name", () => {
		const result = Workspace.create({
			name: "  Trimmed  ",
			ownerId: "owner-id",
			workspaceCompany: validCompany(),
		});

		expect(result.isSuccess).toBe(true);
		expect(result.value.name).toBe("Trimmed");
	});

	test("Should succeed with name containing special characters", () => {
		const result = Workspace.create({
			name: "Workspace @#$%^&*()",
			ownerId: "owner-id",
			workspaceCompany: validCompany(),
		});

		expect(result.isSuccess).toBe(true);
		expect(result.value.name).toBe("Workspace @#$%^&*()");
	});

	test("Should succeed with name containing unicode characters", () => {
		const result = Workspace.create({
			name: "Español ñáéíóú",
			ownerId: "owner-id",
			workspaceCompany: validCompany(),
		});

		expect(result.isSuccess).toBe(true);
		expect(result.value.name).toBe("Español ñáéíóú");
	});

	test("Should succeed with name containing numbers", () => {
		const result = Workspace.create({
			name: "Workspace 12345",
			ownerId: "owner-id",
			workspaceCompany: validCompany(),
		});

		expect(result.isSuccess).toBe(true);
		expect(result.value.name).toBe("Workspace 12345");
	});

	test("Should generate a valid ULID", () => {
		const result = Workspace.create({
			name: "ULID Test",
			ownerId: "owner-id",
			workspaceCompany: validCompany(),
		});

		expect(result.isSuccess).toBe(true);
		expect(ULID_REGEX.test(result.value.id)).toBe(true);
	});

	test("Should set createdAt equal to updatedAt on creation", () => {
		const result = Workspace.create({
			name: "Timestamp Test",
			ownerId: "owner-id",
			workspaceCompany: validCompany(),
		});

		expect(result.isSuccess).toBe(true);
		expect(result.value.createdAt).toEqual(result.value.updatedAt);
	});

	describe("Workspace.create - prefix generation", () => {
		test("Should generate prefix with only uppercase letters A-Z", () => {
			for (let i = 0; i < 100; i++) {
				const result = Workspace.create({
					name: `Test ${i}`,
					ownerId: "owner-id",
					workspaceCompany: validCompany(),
				});

				expect(result.isSuccess).toBe(true);
				expect(PREFIX_REGEX.test(result.value.prefix)).toBe(true);
			}
		});

		test("Should generate prefixes with a maximum length of 4", () => {
			for (let i = 0; i < 100; i++) {
				const result = Workspace.create({
					name: `Test ${i}`,
					ownerId: "owner-id",
					workspaceCompany: validCompany(),
				});

				expect(result.isSuccess).toBe(true);
				expect(result.value.prefix.length).toBeLessThanOrEqual(4);
			}
		});

		test("Should generate prefixes with exactly 4 characters", () => {
			for (let i = 0; i < 100; i++) {
				const result = Workspace.create({
					name: `Test ${i}`,
					ownerId: "owner-id",
					workspaceCompany: validCompany(),
				});

				expect(result.isSuccess).toBe(true);
				expect(result.value.prefix.length).toBe(4);
			}
		});

		test("Should generate different prefixes on multiple calls", () => {
			const prefixes = new Set<string>();

			for (let i = 0; i < 50; i++) {
				const result = Workspace.create({
					name: `Test ${i}`,
					ownerId: "owner-id",
					workspaceCompany: validCompany(),
				});

				expect(result.isSuccess).toBe(true);
				prefixes.add(result.value.prefix);
			}

			expect(prefixes.size).toBeGreaterThan(1);
		});
	});
});

describe("WorkspaceCompany.create", () => {
	const validCompanyData = {
		name: "Mi Empresa",
		phone: "5512345678",
		email: "contacto@empresa.com",
		address: "Calle Principal 123",
	};

	test("Should create a company with valid data", () => {
		const result = WorkspaceCompany.create(validCompanyData);

		expect(result.isSuccess).toBe(true);
		expect(result.value.name).toBe("Mi Empresa");
		expect(result.value.phone).toBe("5512345678");
		expect(result.value.email).toBe("contacto@empresa.com");
		expect(result.value.address).toBe("Calle Principal 123");
		expect(result.value.logoKey).toBeNull();
	});

	test("Should trim whitespace from all fields", () => {
		const result = WorkspaceCompany.create({
			...validCompanyData,
			name: "  Mi Empresa  ",
			phone: "  5512345678  ",
			email: "  contacto@empresa.com  ",
			address: "  Calle Principal 123  ",
		});

		expect(result.isSuccess).toBe(true);
		expect(result.value.name).toBe("Mi Empresa");
		expect(result.value.phone).toBe("5512345678");
		expect(result.value.email).toBe("contacto@empresa.com");
		expect(result.value.address).toBe("Calle Principal 123");
	});

	test("Should set logoKey to null initially", () => {
		const result = WorkspaceCompany.create(validCompanyData);

		expect(result.isSuccess).toBe(true);
		expect(result.value.logoKey).toBeNull();
	});

	describe("Name validation", () => {
		test("Should return WORKSPACE_COMPANY_NAME_REQUIRED when name is empty", () => {
			const result = WorkspaceCompany.create({
				...validCompanyData,
				name: "",
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(
				WORKSPACE_ERROR_CODES.COMPANY_NAME_REQUIRED,
			);
		});

		test("Should return WORKSPACE_COMPANY_NAME_REQUIRED when name is whitespace only", () => {
			const result = WorkspaceCompany.create({
				...validCompanyData,
				name: "   ",
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(
				WORKSPACE_ERROR_CODES.COMPANY_NAME_REQUIRED,
			);
		});

		test("Should return WORKSPACE_COMPANY_NAME_TOO_LONG when name exceeds 250 chars", () => {
			const result = WorkspaceCompany.create({
				...validCompanyData,
				name: "a".repeat(251),
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(
				WORKSPACE_ERROR_CODES.COMPANY_NAME_TOO_LONG,
			);
		});

		test("Should succeed when name is exactly 250 chars", () => {
			const result = WorkspaceCompany.create({
				...validCompanyData,
				name: "a".repeat(250),
			});

			expect(result.isSuccess).toBe(true);
			expect(result.value.name.length).toBe(250);
		});
	});

	describe("Phone validation", () => {
		test("Should return WORKSPACE_COMPANY_PHONE_REQUIRED when phone is empty", () => {
			const result = WorkspaceCompany.create({
				...validCompanyData,
				phone: "",
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(
				WORKSPACE_ERROR_CODES.COMPANY_PHONE_REQUIRED,
			);
		});

		test("Should return WORKSPACE_COMPANY_PHONE_REQUIRED when phone is whitespace only", () => {
			const result = WorkspaceCompany.create({
				...validCompanyData,
				phone: "   ",
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(
				WORKSPACE_ERROR_CODES.COMPANY_PHONE_REQUIRED,
			);
		});

		test("Should return WORKSPACE_COMPANY_PHONE_INVALID when phone has fewer than 10 digits", () => {
			const result = WorkspaceCompany.create({
				...validCompanyData,
				phone: "551234567",
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(
				WORKSPACE_ERROR_CODES.COMPANY_PHONE_INVALID,
			);
		});

		test("Should return WORKSPACE_COMPANY_PHONE_INVALID when phone has more than 10 digits", () => {
			const result = WorkspaceCompany.create({
				...validCompanyData,
				phone: "55123456789",
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(
				WORKSPACE_ERROR_CODES.COMPANY_PHONE_INVALID,
			);
		});

		test("Should return WORKSPACE_COMPANY_PHONE_INVALID when phone starts with 0", () => {
			const result = WorkspaceCompany.create({
				...validCompanyData,
				phone: "0123456789",
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(
				WORKSPACE_ERROR_CODES.COMPANY_PHONE_INVALID,
			);
		});

		test("Should return WORKSPACE_COMPANY_PHONE_INVALID when phone contains non-numeric characters", () => {
			const result = WorkspaceCompany.create({
				...validCompanyData,
				phone: "55123456AB",
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(
				WORKSPACE_ERROR_CODES.COMPANY_PHONE_INVALID,
			);
		});

		test("Should succeed with valid 10-digit phone numbers", () => {
			const validPhones = ["5512345678", "8112345678", "9991234567"];

			for (const phone of validPhones) {
				const result = WorkspaceCompany.create({
					...validCompanyData,
					phone,
				});

				expect(result.isSuccess).toBe(true);
				expect(result.value.phone).toBe(phone);
			}
		});
	});

	describe("Email validation", () => {
		test("Should return WORKSPACE_COMPANY_EMAIL_REQUIRED when email is empty", () => {
			const result = WorkspaceCompany.create({
				...validCompanyData,
				email: "",
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(
				WORKSPACE_ERROR_CODES.COMPANY_EMAIL_REQUIRED,
			);
		});

		test("Should return WORKSPACE_COMPANY_EMAIL_REQUIRED when email is whitespace only", () => {
			const result = WorkspaceCompany.create({
				...validCompanyData,
				email: "   ",
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(
				WORKSPACE_ERROR_CODES.COMPANY_EMAIL_REQUIRED,
			);
		});

		test("Should return WORKSPACE_COMPANY_EMAIL_INVALID when email has no @", () => {
			const result = WorkspaceCompany.create({
				...validCompanyData,
				email: "empresa.com",
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(
				WORKSPACE_ERROR_CODES.COMPANY_EMAIL_INVALID,
			);
		});

		test("Should return WORKSPACE_COMPANY_EMAIL_INVALID when email has no domain", () => {
			const result = WorkspaceCompany.create({
				...validCompanyData,
				email: "empresa@",
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(
				WORKSPACE_ERROR_CODES.COMPANY_EMAIL_INVALID,
			);
		});

		test("Should return WORKSPACE_COMPANY_EMAIL_INVALID when email has spaces", () => {
			const result = WorkspaceCompany.create({
				...validCompanyData,
				email: "empresa @example.com",
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(
				WORKSPACE_ERROR_CODES.COMPANY_EMAIL_INVALID,
			);
		});

		test("Should succeed with valid email formats", () => {
			const validEmails = [
				"test@example.com",
				"user.name@domain.co",
				"empresa+tag@gmail.com",
				"info@company.org.mx",
			];

			for (const email of validEmails) {
				const result = WorkspaceCompany.create({
					...validCompanyData,
					email,
				});

				expect(result.isSuccess).toBe(true);
				expect(result.value.email).toBe(email);
			}
		});
	});

	describe("Address validation", () => {
		test("Should return WORKSPACE_COMPANY_ADDRESS_REQUIRED when address is empty", () => {
			const result = WorkspaceCompany.create({
				...validCompanyData,
				address: "",
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(
				WORKSPACE_ERROR_CODES.COMPANY_ADDRESS_REQUIRED,
			);
		});

		test("Should return WORKSPACE_COMPANY_ADDRESS_REQUIRED when address is whitespace only", () => {
			const result = WorkspaceCompany.create({
				...validCompanyData,
				address: "   ",
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(
				WORKSPACE_ERROR_CODES.COMPANY_ADDRESS_REQUIRED,
			);
		});

		test("Should return WORKSPACE_COMPANY_ADDRESS_TOO_LONG when address exceeds 255 chars", () => {
			const result = WorkspaceCompany.create({
				...validCompanyData,
				address: "a".repeat(256),
			});

			expect(result.isFailure).toBe(true);
			expect(result.error.code).toBe(
				WORKSPACE_ERROR_CODES.COMPANY_ADDRESS_TOO_LONG,
			);
		});

		test("Should succeed when address is exactly 255 chars", () => {
			const result = WorkspaceCompany.create({
				...validCompanyData,
				address: "a".repeat(255),
			});

			expect(result.isSuccess).toBe(true);
			expect(result.value.address.length).toBe(255);
		});
	});
});

describe("Workspace.updateDetails", () => {
	const validCompanyData = {
		name: "Mi Empresa",
		phone: "5512345678",
		email: "contacto@empresa.com",
		address: "Calle Principal 123",
	};

	const createWorkspace = (logoKey: string | null = "logos/existing.png") => {
		const company = WorkspaceCompany.create(validCompanyData, logoKey);
		const workspace = Workspace.create({
			name: "Espacio original",
			ownerId: "owner-id",
			workspaceCompany: company.value,
		});

		return workspace.value;
	};

	test("Should normalize workspace and company data while preserving the logo key", () => {
		const workspace = createWorkspace();

		const result = workspace.updateDetails({
			name: "  Espacio actualizado  ",
			companyDetails: {
				name: "  Nueva Empresa  ",
				phone: "  5512345678  ",
				email: "  NUEVO@EMPRESA.COM  ",
				address: "  Nueva Dirección 456  ",
			},
		});

		expect(result.isSuccess).toBe(true);
		expect(workspace.name).toBe("Espacio actualizado");
		expect(workspace.company.name).toBe("Nueva Empresa");
		expect(workspace.company.phone).toBe("5512345678");
		expect(workspace.company.email).toBe("nuevo@empresa.com");
		expect(workspace.company.address).toBe("Nueva Dirección 456");
		expect(workspace.company.logoKey).toBe("logos/existing.png");
	});

	test("Should return WORKSPACE_NAME_REQUIRED when name is empty and keep data unchanged", () => {
		const workspace = createWorkspace();

		const result = workspace.updateDetails({
			name: "   ",
			companyDetails: validCompanyData,
		});

		expect(result.isFailure).toBe(true);
		expect(result.error.code).toBe(WORKSPACE_ERROR_CODES.NAME_REQUIRED);
		expect(workspace.name).toBe("Espacio original");
		expect(workspace.company.name).toBe("Mi Empresa");
	});

	test("Should return WORKSPACE_NAME_TOO_LONG when name exceeds 250 chars", () => {
		const workspace = createWorkspace();

		const result = workspace.updateDetails({
			name: "a".repeat(251),
			companyDetails: validCompanyData,
		});

		expect(result.isFailure).toBe(true);
		expect(result.error.code).toBe(WORKSPACE_ERROR_CODES.NAME_TOO_LONG);
		expect(workspace.name).toBe("Espacio original");
	});

	test("Should return company validation errors without mutating the workspace", () => {
		const workspace = createWorkspace();

		const result = workspace.updateDetails({
			name: "Nombre nuevo",
			companyDetails: {
				...validCompanyData,
				email: "correo-invalido",
			},
		});

		expect(result.isFailure).toBe(true);
		expect(result.error.code).toBe(WORKSPACE_ERROR_CODES.COMPANY_EMAIL_INVALID);
		expect(workspace.name).toBe("Espacio original");
		expect(workspace.company.email).toBe("contacto@empresa.com");
	});
});

describe("Workspace logo key lifecycle", () => {
	const validCompanyData = {
		name: "Mi Empresa",
		phone: "5512345678",
		email: "contacto@empresa.com",
		address: "Calle Principal 123",
	};

	const createWorkspace = (logoKey: string | null) => {
		const company = WorkspaceCompany.create(validCompanyData, logoKey);
		const workspace = Workspace.create({
			name: "Espacio original",
			ownerId: "owner-id",
			workspaceCompany: company.value,
		});

		return workspace.value;
	};

	test("Should set the initial logo key and update updatedAt when no logo exists", () => {
		const workspace = createWorkspace(null);
		workspace.updatedAt = new Date(0);

		const result = workspace.setInitialLogoKey("workspaces/ws/logo-1.jpg");

		expect(result.isSuccess).toBe(true);
		expect(workspace.company.logoKey).toBe("workspaces/ws/logo-1.jpg");
		expect(workspace.updatedAt.getTime()).toBeGreaterThan(0);
	});

	test("Should return LOGO_ALREADY_EXISTS when setting an initial logo on a workspace that already has one", () => {
		const workspace = createWorkspace("workspaces/ws/logo-old.jpg");
		workspace.updatedAt = new Date(0);

		const result = workspace.setInitialLogoKey("workspaces/ws/logo-new.jpg");

		expect(result.isFailure).toBe(true);
		expect(result.error.code).toBe(WORKSPACE_ERROR_CODES.LOGO_ALREADY_EXISTS);
		expect(workspace.company.logoKey).toBe("workspaces/ws/logo-old.jpg");
		expect(workspace.updatedAt.getTime()).toBe(0);
	});

	test("Should replace the logo key and update updatedAt when a logo already exists", () => {
		const workspace = createWorkspace("workspaces/ws/logo-old.jpg");
		workspace.updatedAt = new Date(0);

		const result = workspace.updateLogoKey("workspaces/ws/logo-new.jpg");

		expect(result.isSuccess).toBe(true);
		expect(workspace.company.logoKey).toBe("workspaces/ws/logo-new.jpg");
		expect(workspace.updatedAt.getTime()).toBeGreaterThan(0);
	});

	test("Should return LOGO_NOT_REGISTERED when updating a logo on a workspace without one", () => {
		const workspace = createWorkspace(null);
		workspace.updatedAt = new Date(0);

		const result = workspace.updateLogoKey("workspaces/ws/logo-new.jpg");

		expect(result.isFailure).toBe(true);
		expect(result.error.code).toBe(WORKSPACE_ERROR_CODES.LOGO_NOT_REGISTERED);
		expect(workspace.company.logoKey).toBeNull();
		expect(workspace.updatedAt.getTime()).toBe(0);
	});
});
