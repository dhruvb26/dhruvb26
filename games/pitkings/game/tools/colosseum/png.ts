/** Just enough PNG: 8-bit RGBA, no interlacing. */
import { readFileSync, writeFileSync } from "node:fs";
import { crc32, deflateSync, inflateSync } from "node:zlib";
import { Picture } from "./picture";

export function savePng(path: string, { width, height, data }: Picture): void {
	const rows = Buffer.alloc((width * 4 + 1) * height);
	for (let y = 0; y < height; y++) {
		rows.set(data.subarray(y * width * 4, (y + 1) * width * 4), y * (width * 4 + 1) + 1);
	}
	const chunk = (type: string, body: Buffer) => {
		const named = Buffer.concat([Buffer.from(type), body]);
		const size = Buffer.alloc(4);
		const check = Buffer.alloc(4);
		size.writeUInt32BE(body.length);
		check.writeUInt32BE(crc32(named));
		return Buffer.concat([size, named, check]);
	};
	const header = Buffer.alloc(13);
	header.writeUInt32BE(width, 0);
	header.writeUInt32BE(height, 4);
	header.set([8, 6, 0, 0, 0], 8);
	writeFileSync(
		path,
		Buffer.concat([
			Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
			chunk("IHDR", header),
			chunk("IDAT", deflateSync(rows, { level: 9 })),
			chunk("IEND", Buffer.alloc(0)),
		]),
	);
}

function paeth(left: number, up: number, corner: number): number {
	const guess = left + up - corner;
	const [a, b, c] = [left, up, corner].map((value) => Math.abs(guess - value));
	if (a <= b && a <= c) return left;
	return b <= c ? up : corner;
}

export function loadPng(path: string): Picture {
	const file = readFileSync(path);
	const width = file.readUInt32BE(16);
	const height = file.readUInt32BE(20);
	const parts: Buffer[] = [];
	for (let at = 8; at < file.length; ) {
		const size = file.readUInt32BE(at);
		if (file.toString("latin1", at + 4, at + 8) === "IDAT") {
			parts.push(file.subarray(at + 8, at + 8 + size));
		}
		at += size + 12;
	}
	const raw = inflateSync(Buffer.concat(parts));
	const picture = new Picture(width, height);
	const { data } = picture;
	const stride = width * 4;
	for (let y = 0; y < height; y++) {
		const filter = raw[y * (stride + 1)];
		for (let i = 0; i < stride; i++) {
			const at = y * stride + i;
			const left = i >= 4 ? data[at - 4] : 0;
			const up = y > 0 ? data[at - stride] : 0;
			const corner = i >= 4 && y > 0 ? data[at - stride - 4] : 0;
			const guess = [0, left, up, (left + up) >> 1, paeth(left, up, corner)][filter];
			data[at] = (raw[y * (stride + 1) + 1 + i] + guess) & 255;
		}
	}
	return picture;
}
