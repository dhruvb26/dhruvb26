"use client";

import { Show } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname } from "next/navigation";

const pages = [
	{ href: "/lab/board", name: "Board" },
	{ href: "/lab/references", name: "References" },
];

/** Floating links between the lab pages. Lines up with the theme toggle, styled like LabControls. */
export function LabNav() {
	const pathname = usePathname();
	return (
		<Show when="signed-in" fallback={null}>
			<nav
				aria-label="Lab"
				className="fixed top-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-4 whitespace-nowrap"
			>
				{pages.map(({ href, name }) => (
					<Link
						key={href}
						href={href}
						aria-current={pathname === href ? "page" : undefined}
						className="flex h-8 items-center text-sm text-muted-foreground/50 transition-colors duration-200 hover:text-muted-foreground aria-[current=page]:text-foreground"
					>
						{name}
					</Link>
				))}
			</nav>
		</Show>
	);
}
