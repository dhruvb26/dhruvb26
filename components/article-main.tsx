/**
 * Page column for wiki and project articles. From md up, the 42rem text column (max-w-3xl minus its
 * padding) is centered on the window rather than on the space beside the sidebar. When there isn't
 * room for that, it sits right next to the sidebar.
 */
export function ArticleMain({ children }: { children: React.ReactNode }) {
	return (
		<main className="w-full max-w-3xl pr-8 pl-4 sm:pr-12 sm:pl-6 md:ml-[max(0px,calc((100vw-42rem)/2-var(--sidebar-width)-2rem))] md:pr-16 md:pl-8 pt-(--shell-top) pb-10 md:pb-16">
			{children}
		</main>
	);
}
