import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Dhruv Bansal";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * The thumbnail shown when dhruv-b.dev is shared (LinkedIn, Slack, X, ...):
 * the site's gradient (app/og-background.jpg, pre-cropped to 1200x630) with the
 * name in the top-left corner and the domain in the bottom-right.
 */
export default async function OpengraphImage() {
	const background = await readFile(join(process.cwd(), "app/og-background.jpg"));
	const backgroundSrc = `data:image/jpeg;base64,${background.toString("base64")}`;

	return new ImageResponse(
		<div
			style={{
				width: "100%",
				height: "100%",
				display: "flex",
				flexDirection: "column",
				justifyContent: "space-between",
				padding: "64px 72px",
				color: "#000000",
			}}
		>
			{/* biome-ignore lint/performance/noImgElement: ImageResponse renders to a static image */}
			<img
				src={backgroundSrc}
				alt=""
				width={size.width}
				height={size.height}
				style={{ position: "absolute", top: 0, left: 0 }}
			/>
			<div style={{ fontSize: 56, letterSpacing: "-0.02em" }}>Dhruv Bansal</div>
			<div style={{ alignSelf: "flex-end", fontSize: 28 }}>dhruv-b.dev</div>
		</div>,
		size,
	);
}
