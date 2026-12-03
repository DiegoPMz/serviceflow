import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
	type RegisterClientContactUseCaseInput,
	registerClientContact,
} from "./register-client-contact.use-case";

export function useRegisterClientContact() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (variables: RegisterClientContactUseCaseInput) =>
			registerClientContact(variables),

		onSuccess: async () => {
			await queryClient.invalidateQueries({
				queryKey: ["client-contacts"],
			});

			toast.success("Contacto registrado");
		},
	});
}
