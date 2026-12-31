"use client";

import { useState } from "react";

export interface PinProps {
	pinId: string;
	/** Path on Pinterest's image host, without the size folder or extension. */
	image: string;
	size: [width: number, height: number];
	alt: string;
	/** What is worth borrowing from this reference. */
	note: string;
}

export function PinReference({ pinId, image, size, alt, note }: PinProps) {
	const [failed, setFailed] = useState(false);
	const [width, height] = size;

	return (
		<figure>
			<div className="bg-muted" style={{ aspectRatio: `${width} / ${height}` }}>
				{failed ? (
					<p className="p-6 text-sm text-muted-foreground">Image did not load. {alt}.</p>
				) : (
					// biome-ignore lint/performance/noImgElement: remote reference, not a site asset to optimize
					<img
						src={`https://i.pinimg.com/736x/${image}.jpg`}
						alt={alt}
						width={width}
						height={height}
						draggable={false}
						referrerPolicy="no-referrer"
						onError={() => setFailed(true)}
						className="block size-full object-cover"
					/>
				)}
			</div>
			<figcaption className="p-4 text-base text-foreground">
				{note}{" "}
				<a
					href={`https://www.pinterest.com/pin/${pinId}/`}
					target="_blank"
					rel="noreferrer"
					draggable={false}
					className="text-link underline-offset-4 hover:underline"
				>
					Open pin
				</a>
			</figcaption>
		</figure>
	);
}
