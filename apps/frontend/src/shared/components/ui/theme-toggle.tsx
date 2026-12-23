import { cn } from "cn";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/shared/theme";
import { Button } from "./button";

export function ThemeToggle({ className }: { className?: string }) {
	const { resolvedTheme, toggleTheme } = useTheme();
	const isDark = resolvedTheme === "dark";
	const label = isDark ? "Usar modo claro" : "Usar modo oscuro";

	return (
		<Button
			type="button"
			variant="outline"
			size="icon-lg"
			onClick={toggleTheme}
			aria-label={label}
			aria-pressed={isDark}
			title={label}
			className={cn(className)}
		>
			{isDark ? <Sun /> : <Moon />}
		</Button>
	);
}
