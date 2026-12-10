import Link from "next/link";

export default function NotFound() {
	return (
		<div className="flex flex-col flex-1 bg-background">
			<main className="flex flex-1 w-full max-w-3xl mx-auto md:ml-[15%] md:mr-auto flex-col items-start justify-center py-40 px-6 sm:px-10 md:px-16 bg-background">
				<h1 className="text-xl font-medium">404</h1>
				<p className="text-muted-foreground mt-2">this page doesn&apos;t exist.</p>
				<Link href="/" className="mt-6 text-base underline-offset-3 hover:underline">
					go home
				</Link>
			</main>
		</div>
	);
}
