import { useClerk, useUser } from "@clerk/react";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useTransition } from "react";

export function useProfile() {
	const { isLoaded, user } = useUser();
	const { signOut } = useClerk();
	const queryClient = useQueryClient();
	const [isSigningOut, startSignOutTransition] = useTransition();

	const handleSignOut = useCallback(() => {
		startSignOutTransition(async () => {
			try {
				await signOut();
				queryClient.clear();
			} catch (error) {
				console.error("Error al cerrar sesión:", error);
			}
		});
	}, [queryClient, signOut]);

	const userName = user?.fullName ?? user?.username ?? "Usuario";

	return {
		isLoading: !isLoaded,
		isSigningOut,
		userName,
		userAvatar: user?.imageUrl,
		userEmail: user?.primaryEmailAddress?.emailAddress,
		signOut: handleSignOut,
	};
}
