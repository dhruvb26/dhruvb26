"use client";

import { useTheme } from "next-themes";

/** Day: a gooey splat with a droplet flung off it. */
function DayIcon({ className }: { className?: string }) {
	return (
		<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className={className}>
			<path d="M9.24 15.75C8.8 15.53 8.33 15.45 7.87 15.29C7.41 15.12 6.9 14.99 6.48 14.74C6.05 14.49 5.64 14.15 5.33 13.79C5.01 13.42 4.76 13 4.59 12.55C4.41 12.1 4.36 11.58 4.27 11.09C4.18 10.6 4.21 10.07 4.06 9.6C3.92 9.13 3.63 8.7 3.41 8.26C3.19 7.83 2.84 7.45 2.72 6.99C2.61 6.54 2.56 5.95 2.72 5.52C2.88 5.09 3.28 4.63 3.69 4.42C4.09 4.21 4.69 4.18 5.15 4.27C5.6 4.36 6 4.69 6.4 4.98C6.79 5.26 7.09 5.73 7.51 5.98C7.93 6.23 8.43 6.41 8.91 6.49C9.39 6.56 9.92 6.51 10.4 6.42C10.87 6.33 11.3 6.1 11.77 5.96C12.24 5.82 12.73 5.61 13.22 5.59C13.7 5.58 14.26 5.65 14.68 5.86C15.09 6.06 15.49 6.44 15.7 6.85C15.92 7.25 16.03 7.83 15.98 8.3C15.93 8.77 15.68 9.26 15.41 9.67C15.14 10.07 14.65 10.36 14.38 10.75C14.1 11.14 13.8 11.57 13.75 12.02C13.71 12.48 13.98 12.99 14.12 13.46C14.26 13.94 14.56 14.4 14.6 14.88C14.64 15.36 14.58 15.94 14.37 16.33C14.15 16.73 13.73 17.11 13.3 17.27C12.88 17.43 12.29 17.41 11.83 17.29C11.37 17.17 10.96 16.82 10.53 16.56C10.1 16.3 9.69 15.96 9.24 15.75Z" />
			<circle cx="17.2" cy="3.6" r="1.4" />
		</svg>
	);
}

/** Night: the goo slumped into a crescent, cradling its droplet. */
function NightIcon({ className }: { className?: string }) {
	return (
		<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className={className}>
			<path d="M8.12 16.66C7.62 16.59 7.12 16.56 6.64 16.41C6.17 16.27 5.7 16.07 5.28 15.8C4.86 15.52 4.45 15.15 4.13 14.77C3.81 14.38 3.55 13.95 3.37 13.48C3.18 13.02 3.06 12.48 3.01 11.98C2.96 11.48 3.03 10.99 3.07 10.48C3.1 9.98 3.2 9.45 3.23 8.94C3.26 8.44 3.24 7.94 3.24 7.44C3.23 6.94 3.15 6.44 3.22 5.94C3.29 5.45 3.39 4.89 3.63 4.46C3.87 4.03 4.23 3.62 4.64 3.38C5.06 3.14 5.64 2.99 6.12 3C6.61 3.01 7.12 3.2 7.54 3.45C7.96 3.69 8.4 4.09 8.67 4.49C8.94 4.9 9.08 5.4 9.18 5.88C9.28 6.36 9.19 6.88 9.25 7.38C9.3 7.88 9.36 8.43 9.51 8.91C9.67 9.38 9.87 9.85 10.18 10.24C10.49 10.62 10.93 10.97 11.36 11.22C11.8 11.47 12.27 11.63 12.76 11.75C13.25 11.86 13.82 11.79 14.3 11.92C14.78 12.05 15.3 12.2 15.64 12.53C15.97 12.85 16.2 13.38 16.31 13.85C16.42 14.33 16.42 14.92 16.29 15.38C16.15 15.85 15.87 16.32 15.51 16.65C15.16 16.98 14.63 17.23 14.16 17.37C13.68 17.5 13.17 17.48 12.67 17.43C12.17 17.39 11.65 17.21 11.15 17.11C10.66 17.01 10.19 16.89 9.68 16.82C9.18 16.74 8.63 16.73 8.12 16.66Z" />
			<circle cx="13.8" cy="6.6" r="1.9" />
		</svg>
	);
}

export function ModeToggle() {
	const { resolvedTheme, setTheme } = useTheme();

	// Below md it sits inside the page gutter so it doesn't cover text scrolling past.
	// Both icons render and CSS picks one, so the static HTML is right before hydration.
	return (
		<button
			type="button"
			aria-label="Toggle dark mode"
			onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
			className="fixed top-6 right-1 z-50 sm:right-2 md:right-6 flex size-8 cursor-pointer items-center justify-center rounded-md bg-background text-muted-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground"
		>
			<DayIcon className="size-5 dark:hidden" />
			<NightIcon className="hidden size-5 dark:block" />
		</button>
	);
}
