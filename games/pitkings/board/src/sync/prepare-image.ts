import type { Size } from "../model/geometry";

/** Longest side, in pixels. Inline previews live inside a document, so they must stay tiny. */
const MAX_UPLOAD_SIDE = 1400;
const MAX_INLINE_SIDE = 320;

export interface PreparedImage {
	size: Size;
	source: { asset: string } | { src: string };
}

export function isImageFile(file: File): boolean {
	return file.type.startsWith("image/");
}

function shrink(bitmap: ImageBitmap, maxSide: number): HTMLCanvasElement {
	const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
	const canvas = document.createElement("canvas");
	canvas.width = Math.max(1, Math.round(bitmap.width * scale));
	canvas.height = Math.max(1, Math.round(bitmap.height * scale));
	canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
	return canvas;
}

function toJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
	return new Promise((resolve, reject) => {
		canvas.toBlob(
			(blob) => (blob ? resolve(blob) : reject(new Error("couldn't convert that image"))),
			"image/jpeg",
			0.86,
		);
	});
}

/** Shrinks an image and stores it: uploaded when possible, otherwise as an inline preview. */
export async function prepareImage(
	bitmap: ImageBitmap,
	assets: ClaudeAssets | null,
): Promise<PreparedImage> {
	const canvas = shrink(bitmap, assets ? MAX_UPLOAD_SIDE : MAX_INLINE_SIDE);
	const size = { w: canvas.width, h: canvas.height };
	if (!assets) return { size, source: { src: canvas.toDataURL("image/jpeg", 0.7) } };
	const uploaded = await assets.upload(await toJpeg(canvas));
	return { size, source: { asset: String(uploaded.id) } };
}
