"use client";

import { Show } from "@clerk/nextjs";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LabControls } from "@/components/lab-controls";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarMenuSub,
	SidebarMenuSubButton,
	SidebarMenuSubItem,
	SidebarProvider,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import type { WikiCategory } from "@/lib/wiki";

interface ProjectLink {
	slug: string;
	title: string;
}

const socialLinks = [
	{ label: "GitHub", href: "https://github.com/dhruvb26" },
	{ label: "LinkedIn", href: "https://www.linkedin.com/in/dhruvb26/" },
	{ label: "@itsdhruvb", href: "https://x.com/itsdhruvb" },
];

// Link styling matches inline markdown links; h-8 + px-2 match sidebar menu button rhythm.
const linkClass = "flex h-8 items-center px-2 text-link underline-offset-3 hover:underline";

// Sidebar never scrolls as a whole: an open section shrinks to the space left
// and its sub-menu scrolls on its own, keeping top-level items and footer in view.
// The open top-level section (Projects/Wiki) is the only scroll area; nested category
// lists keep their full height so nothing inside them gets squeezed out of view.
const sectionSubMenuClass = "scroll-fade mr-0 min-h-0 overflow-x-hidden overflow-y-auto py-0 pr-0";
// Category headers stick to the top of the section while their articles scroll
// (IDE-explorer "sticky scroll"); the next header pushes the previous one off.
// Articles get scroll margin so revealing one never tucks it under its sticky header.
const nestedSubMenuClass = "mr-0 pr-0 [&_[data-sidebar=menu-sub-button]]:scroll-mt-14";

// Below md titles truncate (primitive's last-span truncate); md+ they wrap.
const wrapButtonClass = "md:h-auto md:min-h-7 md:py-1.5 md:leading-snug";
const wrapTextClass = "min-w-0 md:overflow-visible! md:whitespace-normal! md:wrap-anywhere";

function sectionItemClass(isOpen: boolean) {
	return isOpen ? "flex min-h-0 flex-col" : "shrink-0";
}

function activeSlug(pathname: string, section: string, firstSlug?: string) {
	if (pathname === section) return firstSlug;
	return pathname.startsWith(`${section}/`)
		? pathname.slice(section.length + 1).replace(/\/$/, "")
		: null;
}

function startTitleScroll(event: React.SyntheticEvent<HTMLAnchorElement>) {
	const link = event.currentTarget;
	const viewport = link.querySelector<HTMLElement>(".sidebar-title-viewport");
	const full = link.querySelector<HTMLElement>(".sidebar-title-full");
	if (!viewport) return;
	if (!full) return;
	const distance = Math.ceil(full.getBoundingClientRect().width - viewport.clientWidth);
	if (distance <= 1) {
		delete link.dataset.overflowing;
		return;
	}

	link.style.setProperty("--title-pan-distance", `${distance}px`);
	link.style.setProperty("--title-pan-duration", `${Math.max(2, distance / 65 + 0.8)}s`);
	link.dataset.overflowing = "true";
}

function stopTitleScroll(event: React.SyntheticEvent<HTMLAnchorElement>) {
	delete event.currentTarget.dataset.overflowing;
}

type TitleOverflow = "wrap" | "scroll";

/** How long sub-item titles behave. "scroll" truncates and pans the full title on hover/focus. */
const TITLE_OVERFLOW: TitleOverflow = "wrap";

/** Ref callback: marks which edges of a scroll area have content cut off (for `.scroll-fade`). */
function trackScrollEdges(el: HTMLElement | null) {
	if (!el) return;
	const update = () => {
		el.toggleAttribute("data-fade-top", el.scrollTop > 1);
		el.toggleAttribute("data-fade-bottom", el.scrollTop + el.clientHeight < el.scrollHeight - 1);
	};
	update();
	el.addEventListener("scroll", update, { passive: true });
	// Content height changes when categories expand/collapse or titles rewrap.
	const observer = new ResizeObserver(update);
	observer.observe(el);
	for (const child of el.children) observer.observe(child);
	return () => {
		el.removeEventListener("scroll", update);
		observer.disconnect();
	};
}

/** Keeps the selected sub-item visible inside its scrollable section, on navigation and resize. */
function ScrollActiveItemIntoView({ pathname }: { pathname: string }) {
	// biome-ignore lint/correctness/useExhaustiveDependencies: re-run on route change
	useEffect(() => {
		const active = document.querySelector<HTMLElement>(
			'[data-sidebar="menu-sub-button"][data-active="true"]',
		);
		if (!active) return;
		let frame = 0;
		const reveal = () => {
			active.scrollIntoView({ block: "nearest" });
			// Layout can shift once more after a resize settles (e.g. scrollbar appearing),
			// so check again on the next frame.
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() => active.scrollIntoView({ block: "nearest" }));
		};
		reveal();
		// Item heights change with viewport size (wrap vs truncate, root font size), so
		// re-reveal whenever the item or its scroll area is resized.
		const observer = new ResizeObserver(reveal);
		observer.observe(active);
		let scroller = active.parentElement;
		while (scroller && getComputedStyle(scroller).overflowY !== "auto") {
			scroller = scroller.parentElement;
		}
		if (scroller) observer.observe(scroller);
		return () => {
			observer.disconnect();
			cancelAnimationFrame(frame);
		};
	}, [pathname]);
	return null;
}

function TitleLink({
	href,
	title,
	isActive,
	overflow = TITLE_OVERFLOW,
}: {
	href: string;
	title: string;
	isActive: boolean;
	overflow?: TitleOverflow;
}) {
	if (overflow === "wrap") {
		return (
			<SidebarMenuSubButton asChild isActive={isActive} className={wrapButtonClass}>
				<Link href={href} aria-current={isActive ? "page" : undefined}>
					<span className={wrapTextClass}>{title}</span>
				</Link>
			</SidebarMenuSubButton>
		);
	}

	return (
		<SidebarMenuSubButton asChild isActive={isActive}>
			<Link
				href={href}
				aria-current={isActive ? "page" : undefined}
				onPointerEnter={startTitleScroll}
				onPointerLeave={stopTitleScroll}
				onFocus={startTitleScroll}
				onBlur={stopTitleScroll}
				className="sidebar-title-link"
			>
				<span className="sidebar-title-viewport relative block min-w-0 flex-1 overflow-hidden">
					<span className="sidebar-title-preview block truncate">{title}</span>
					<span aria-hidden="true" className="sidebar-title-full">
						{title}
					</span>
				</span>
			</Link>
		</SidebarMenuSubButton>
	);
}

export function KnowledgeShell({
	categories,
	projects,
	children,
}: {
	categories: WikiCategory[];
	projects: ProjectLink[];
	children: React.ReactNode;
}) {
	const pathname = usePathname();
	const section = pathname.startsWith("/me/projects")
		? "projects"
		: pathname.startsWith("/me/wiki")
			? "wiki"
			: "me";
	const activeProject = activeSlug(pathname, "/me/projects", projects[0]?.slug);
	const activeWiki = activeSlug(pathname, "/me/wiki", categories[0]?.entries[0]?.slug);
	const activeCategory = categories.find((category) =>
		category.entries.some((entry) => entry.slug === activeWiki),
	)?.name;

	const [openCategories, setOpenCategories] = useState<string[]>(() =>
		activeCategory ? [activeCategory] : [],
	);
	const setCategoryOpen = (name: string, open: boolean) =>
		setOpenCategories((current) => {
			const rest = current.filter((n) => n !== name);
			return open ? [...rest, name] : rest;
		});

	// Navigating to an article in a collapsed category opens it.
	useEffect(() => {
		if (!activeCategory) return;
		setOpenCategories((current) =>
			current.includes(activeCategory) ? current : [...current, activeCategory],
		);
	}, [activeCategory]);

	return (
		<SidebarProvider>
			{/* Top padding minus the h-8 menu button's text inset ((2rem - line-height) / 2), so
			    "About Me" lines up with the page title. */}
			<Sidebar
				collapsible="none"
				aria-label="Site navigation"
				className="sticky top-0 h-svh w-40 shrink-0 pt-[calc(var(--shell-top)-0.375rem)] pb-(--shell-bottom) sm:pt-[calc(var(--shell-top)-0.25rem)] pl-2 md:pl-4 sm:w-52 md:w-(--sidebar-width)"
			>
				<SidebarContent className="overflow-hidden">
					<SidebarGroup className="min-h-0 py-0">
						<SidebarMenu className="min-h-0">
							<SidebarMenuItem className="shrink-0">
								<SidebarMenuButton asChild isActive={section === "me"}>
									<Link href="/" aria-current={section === "me" ? "page" : undefined}>
										<span>About Me</span>
									</Link>
								</SidebarMenuButton>
							</SidebarMenuItem>

							<SidebarMenuItem className={sectionItemClass(section === "projects")}>
								<SidebarMenuButton asChild className="shrink-0" isActive={section === "projects"}>
									<Link
										href="/me/projects"
										aria-current={section === "projects" ? "page" : undefined}
									>
										<span>Projects</span>
									</Link>
								</SidebarMenuButton>
								{section === "projects" ? (
									<SidebarMenuSub ref={trackScrollEdges} className={sectionSubMenuClass}>
										{projects.map((project) => (
											<SidebarMenuSubItem key={project.slug}>
												<TitleLink
													href={`/me/projects/${project.slug}`}
													title={project.title}
													isActive={activeProject === project.slug}
												/>
											</SidebarMenuSubItem>
										))}
									</SidebarMenuSub>
								) : null}
							</SidebarMenuItem>

							<SidebarMenuItem className={sectionItemClass(section === "wiki")}>
								<SidebarMenuButton asChild className="shrink-0" isActive={section === "wiki"}>
									<Link href="/me/wiki" aria-current={section === "wiki" ? "page" : undefined}>
										<span>Wiki</span>
									</Link>
								</SidebarMenuButton>
								{section === "wiki" ? (
									<SidebarMenuSub
										ref={trackScrollEdges}
										className={cn(sectionSubMenuClass, "scroll-fade-bottom-only")}
									>
										{categories.map((category) => {
											return (
												<Collapsible
													key={category.name}
													open={openCategories.includes(category.name)}
													onOpenChange={(open) => setCategoryOpen(category.name, open)}
													className="group/collapsible shrink-0"
													asChild
												>
													<SidebarMenuSubItem>
														<CollapsibleTrigger asChild className="shrink-0">
															<SidebarMenuSubButton
																asChild
																className={cn(
																	wrapButtonClass,
																	"sticky top-0 z-10 bg-sidebar text-left md:items-start",
																)}
															>
																<button type="button" className="w-full cursor-pointer">
																	<ChevronRight
																		aria-hidden="true"
																		className="transition-transform md:mt-px group-data-[state=open]/collapsible:rotate-90"
																	/>
																	<span className={wrapTextClass}>{category.name}</span>
																</button>
															</SidebarMenuSubButton>
														</CollapsibleTrigger>
														<CollapsibleContent>
															<SidebarMenuSub className={nestedSubMenuClass}>
																{category.entries.map((entry) => (
																	<SidebarMenuSubItem key={entry.slug}>
																		<TitleLink
																			href={`/me/wiki/${entry.slug}`}
																			title={entry.title}
																			isActive={activeWiki === entry.slug}
																		/>
																	</SidebarMenuSubItem>
																))}
															</SidebarMenuSub>
														</CollapsibleContent>
													</SidebarMenuSubItem>
												</Collapsible>
											);
										})}
									</SidebarMenuSub>
								) : null}
							</SidebarMenuItem>
						</SidebarMenu>
					</SidebarGroup>
				</SidebarContent>
				{/* py-0: list fades straight into the links; last link's box ends exactly --shell-bottom from the viewport, level with Sign Out. */}
				<SidebarFooter className="px-2 py-0">
					{/* Row on md+, wrapping when it's wider than the sidebar; stacks below md, where the root font scales down. */}
					<nav
						aria-label="Social links"
						className="flex flex-col items-start gap-1 text-sm sm:text-base md:flex-row md:flex-wrap md:items-center"
					>
						{socialLinks.map((link) => (
							<a
								key={link.href}
								href={link.href}
								target="_blank"
								rel="noopener noreferrer"
								className={linkClass}
							>
								{link.label}
							</a>
						))}
						<Show when="signed-in" fallback={null}>
							<Link href="/lab/board" className={linkClass}>
								Lab
							</Link>
						</Show>
					</nav>
				</SidebarFooter>
			</Sidebar>
			<div className="relative flex w-full min-w-0 flex-1 flex-col bg-background">
				<ScrollActiveItemIntoView pathname={pathname} />
				{children}
			</div>
			<LabControls showHome={false} />
		</SidebarProvider>
	);
}
