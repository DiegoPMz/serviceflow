import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
	type UpdateClientContactUseCaseInput,
	updateClientContact,
} from "./update-client-contact.use-case";

export function useUpdateClientContact() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (variables: UpdateClientContactUseCaseInput) =>
			updateClientContact(variables),

		onSuccess: async () => {
			await queryClient.invalidateQueries({
				queryKey: ["client-contacts"],
			});

			toast.success("Contacto actualizado");
		},
	});
}
