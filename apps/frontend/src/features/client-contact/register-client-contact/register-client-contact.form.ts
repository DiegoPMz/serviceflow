import {
	createFormHook,
	createFormHookContexts,
	formOptions,
} from "@tanstack/react-form";
import {
	type CreateClientContactInput,
	CreateClientContactSchema,
} from "./register-client-contact.schema";

export const { fieldContext, formContext, useFieldContext, useFormContext } =
	createFormHookContexts();

export const { useAppForm, withForm, withFieldGroup } = createFormHook({
	fieldContext,
	formContext,
	fieldComponents: {},
	formComponents: {},
});

const defaultValues: CreateClientContactInput = {
	name: "",
	email: "",
	phoneNumber: "",
};

export const registerClientContactFormOptions = formOptions({
	defaultValues,
	canSubmitWhenInvalid: false,
	validators: {
		onSubmit: CreateClientContactSchema,
	},
});
