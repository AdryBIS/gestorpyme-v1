/**
 * Genera static/logo-despacho.png (cuadrado indigo 128x128) sin dependencias.
 * PNG RGB sin transparencia, IHDR + IDAT + IEND.
 */
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const out = join(__dirname, '..', 'static', 'logo-despacho.png');
mkdirSync(dirname(out), { recursive: true });

const W = 128;
const H = 128;
const R = 0x4f;
const G = 0x46;
const B = 0xe5;

/** @param {number} n */
function crc32(buf) {
	let c = ~0;
	for (let i = 0; i < buf.length; i++) {
		c ^= buf[i];
		for (let k = 0; k < 8; k++) c = c & 1 ? (0xedb88320 ^ (c >>> 1)) : c >>> 1;
	}
	return ~c >>> 0;
}

/**
 * @param {string} type
 * @param {Buffer} data
 */
function chunk(type, data) {
	const typeBuf = Buffer.from(type, 'ascii');
	const len = Buffer.alloc(4);
	len.writeUInt32BE(data.length);
	const crcBuf = Buffer.concat([typeBuf, data]);
	const crc = Buffer.alloc(4);
	crc.writeUInt32BE(crc32(crcBuf));
	return Buffer.concat([len, typeBuf, data, crc]);
}

const raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y++) {
	const row = y * (W * 3 + 1);
	raw[row] = 0;
	for (let x = 0; x < W; x++) {
		const i = row + 1 + x * 3;
		const cx = x - 64;
		const cy = y - 64;
		const inCircle = cx * cx + cy * cy <= 58 * 58;
		if (inCircle) {
			raw[i] = R;
			raw[i + 1] = G;
			raw[i + 2] = B;
		} else {
			raw[i] = 0xff;
			raw[i + 1] = 0xff;
			raw[i + 2] = 0xff;
		}
	}
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8;
ihdr[9] = 2;
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;

const png = Buffer.concat([
	Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
	chunk('IHDR', ihdr),
	chunk('IDAT', deflateSync(raw)),
	chunk('IEND', Buffer.alloc(0))
]);

writeFileSync(out, png);
console.log('Wrote', out, png.length, 'bytes');
