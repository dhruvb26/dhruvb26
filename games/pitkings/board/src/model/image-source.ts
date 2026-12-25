import type { ImageItem } from "./items";

const ASSET_ID = /^[\w.-]+$/;
const INLINE_IMAGE = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;

/** Documents are untrusted, so only our own uploads and inline raster images are ever loaded. */
export function imageSource({ asset, src }: ImageItem): string | null {
	if (typeof asset === "string" && ASSET_ID.test(asset)) return `/_blob/${asset}`;
	if (typeof src === "string" && INLINE_IMAGE.test(src)) return src;
	return null;
}
