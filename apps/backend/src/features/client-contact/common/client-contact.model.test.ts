import { describe, expect, test } from "bun:test";
import { ClientContactErrors } from "./client-contact.errors";
import { ClientContact } from "./client-contact.model";

const validContactData = () => ({
	clientId: "client-123",
	name: "María López",
	email: "maria@example.com",
	phoneNumber: "+5215551234567",
});

describe("ClientContact.create", () => {
	test("Should create a contact with valid data", () => {
		const result = ClientContact.create(validContactData());

		expect(result.isSuccess).toBe(true);

		const contact = result.value;
		expect(contact.clientId).toBe("client-123");
		expect(contact.name).toBe("María López");
		expect(contact.email).toBe("maria@example.com");
		expect(contact.phoneNumber).toBe("+5215551234567");
		expect(contact.deactivatedAt).toBeNull();
		expect(contact.isActive).toBe(true);
		expect(contact.id).toBeTruthy();
		expect(contact.createdAt).toBeInstanceOf(Date);
		expect(contact.updatedAt).toBeInstanceOf(Date);
	});

	test("Should trim name, email and phoneNumber", () => {
		const result = ClientContact.create({
			...validContactData(),
			name: "  María López  ",
			email: "  maria@example.com  ",
			phoneNumber: "  +5215551234567  ",
		});

		expect(result.isSuccess).toBe(true);
		expect(result.value.name).toBe("María López");
		expect(result.value.email).toBe("maria@example.com");
		expect(result.value.phoneNumber).toBe("+5215551234567");
	});

	test("Should normalize empty optional values to null", () => {
		const result = ClientContact.create({
			...validContactData(),
			email: "   ",
			phoneNumber: "",
		});

		expect(result.isSuccess).toBe(true);
		expect(result.value.email).toBeNull();
		expect(result.value.phoneNumber).toBeNull();
	});

	test("Should fail when clientId is empty", () => {
		const result = ClientContact.create({
			...validContactData(),
			clientId: "",
		});

		expect(result.isFailure).toBe(true);
		expect(result.error.code).toBe(
			ClientContactErrors.CLIENT_CONTACT_CLIENT_ID_REQUIRED.code,
		);
	});

	test("Should fail when name is empty", () => {
		const result = ClientContact.create({ ...validContactData(), name: "  " });

		expect(result.isFailure).toBe(true);
		expect(result.error.code).toBe(
			ClientContactErrors.CLIENT_CONTACT_NAME_REQUIRED.code,
		);
	});

	test("Should fail when name exceeds 150 characters", () => {
		const result = ClientContact.create({
			...validContactData(),
			name: "a".repeat(151),
		});

		expect(result.isFailure).toBe(true);
		expect(result.error.code).toBe(
			ClientContactErrors.CLIENT_CONTACT_NAME_TOO_LONG.code,
		);
	});

	test("Should fail when email is invalid", () => {
		const result = ClientContact.create({
			...validContactData(),
			email: "not-an-email",
		});

		expect(result.isFailure).toBe(true);
		expect(result.error.code).toBe(
			ClientContactErrors.CLIENT_CONTACT_EMAIL_INVALID.code,
		);
	});

	test("Should fail when email exceeds 200 characters", () => {
		const result = ClientContact.create({
			...validContactData(),
			email: `${"a".repeat(195)}@a.com`,
		});

		expect(result.isFailure).toBe(true);
		expect(result.error.code).toBe(
			ClientContactErrors.CLIENT_CONTACT_EMAIL_TOO_LONG.code,
		);
	});

	test("Should fail when phoneNumber is invalid", () => {
		const result = ClientContact.create({
			...validContactData(),
			phoneNumber: "abc",
		});

		expect(result.isFailure).toBe(true);
		expect(result.error.code).toBe(
			ClientContactErrors.CLIENT_CONTACT_PHONE_INVALID.code,
		);
	});
});

describe("ClientContact.update", () => {
	test("Should update only provided fields", () => {
		const contact = ClientContact.create(validContactData()).value;

		const result = contact.update({ name: "María Actualizada" });

		expect(result.isSuccess).toBe(true);
		expect(contact.name).toBe("María Actualizada");
		expect(contact.email).toBe("maria@example.com");
		expect(contact.phoneNumber).toBe("+5215551234567");
	});

	test("Should allow clearing email and phoneNumber", () => {
		const contact = ClientContact.create(validContactData()).value;

		const result = contact.update({ email: null, phoneNumber: null });

		expect(result.isSuccess).toBe(true);
		expect(contact.email).toBeNull();
		expect(contact.phoneNumber).toBeNull();
	});

	test("Should fail when updating an invalid name", () => {
		const contact = ClientContact.create(validContactData()).value;

		const result = contact.update({ name: "" });

		expect(result.isFailure).toBe(true);
		expect(result.error.code).toBe(
			ClientContactErrors.CLIENT_CONTACT_NAME_REQUIRED.code,
		);
	});

	test("Should fail when updating a deactivated contact", () => {
		const contact = ClientContact.create(validContactData()).value;
		contact.deactivate();

		const result = contact.update({ name: "Otro nombre" });

		expect(result.isFailure).toBe(true);
		expect(result.error.code).toBe(
			ClientContactErrors.CLIENT_CONTACT_ALREADY_DEACTIVATED.code,
		);
	});
});

describe("ClientContact.deactivate", () => {
	test("Should deactivate an active contact", () => {
		const contact = ClientContact.create(validContactData()).value;

		const result = contact.deactivate();

		expect(result.isSuccess).toBe(true);
		expect(contact.isActive).toBe(false);
		expect(contact.deactivatedAt).toBeInstanceOf(Date);
	});

	test("Should fail when deactivating an already deactivated contact", () => {
		const contact = ClientContact.create(validContactData()).value;
		contact.deactivate();

		const result = contact.deactivate();

		expect(result.isFailure).toBe(true);
		expect(result.error.code).toBe(
			ClientContactErrors.CLIENT_CONTACT_ALREADY_DEACTIVATED.code,
		);
	});
});

describe("ClientContact.reconstitute", () => {
	test("Should reconstitute a contact preserving its state", () => {
		const now = new Date();

		const contact = ClientContact.reconstitute({
			id: "01H8X5Y9Z0123456789ABCDEF1",
			clientId: "client-123",
			name: "María López",
			email: null,
			phoneNumber: null,
			deactivatedAt: now,
			createdAt: now,
			updatedAt: now,
		});

		expect(contact.id).toBe("01H8X5Y9Z0123456789ABCDEF1");
		expect(contact.email).toBeNull();
		expect(contact.phoneNumber).toBeNull();
		expect(contact.isActive).toBe(false);
	});
});
