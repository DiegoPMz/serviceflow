import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
	type DeactivateClientContactUseCaseInput,
	deactivateClientContact,
} from "./deactivate-client-contact.use-case";

export function useDeactivateClientContact() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (variables: DeactivateClientContactUseCaseInput) =>
			deactivateClientContact(variables),

		onSuccess: async () => {
			await queryClient.invalidateQueries({
				queryKey: ["client-contacts"],
			});

			toast.success("Contacto desactivado");
		},
	});
}
