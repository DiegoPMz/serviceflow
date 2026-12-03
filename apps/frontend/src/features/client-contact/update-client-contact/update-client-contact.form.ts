import {
	createFormHook,
	createFormHookContexts,
	formOptions,
} from "@tanstack/react-form";
import {
	type UpdateClientContactInput,
	UpdateClientContactSchema,
} from "./update-client-contact.schema";

export const { fieldContext, formContext, useFieldContext, useFormContext } =
	createFormHookContexts();

export const { useAppForm, withForm, withFieldGroup } = createFormHook({
	fieldContext,
	formContext,
	fieldComponents: {},
	formComponents: {},
});

const defaultValues: UpdateClientContactInput = {
	name: "",
	email: "",
	phoneNumber: "",
};

export const updateClientContactFormOptions = formOptions({
	defaultValues,
	canSubmitWhenInvalid: false,
	validators: {
		onSubmit: UpdateClientContactSchema,
	},
});
