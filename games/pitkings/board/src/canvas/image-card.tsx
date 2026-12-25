import { imageSource } from "../model/image-source";
import type { ImageItem } from "../model/items";

export function ImageCard({ image }: { image: ImageItem }) {
	const source = imageSource(image);
	const states = [
		`by-${image.by}`,
		image.mark === "pick" && "is-picked",
		image.mark === "x" && "is-crossed",
		image.pixel && "is-pixel",
	];
	return (
		<figure className={["image", ...states].filter(Boolean).join(" ")}>
			<div className="picture" style={{ height: image.h }}>
				{source && <img src={source} alt={image.caption} draggable={false} />}
				{image.mark === "x" && (
					<svg
						className="cross"
						viewBox="0 0 100 100"
						preserveAspectRatio="none"
						aria-hidden="true"
					>
						<path d="M4 4L96 96M96 4L4 96" />
					</svg>
				)}
			</div>
			{image.mark === "pick" && <span className="badge">✓</span>}
			{image.caption && <figcaption>{image.caption}</figcaption>}
		</figure>
	);
}
