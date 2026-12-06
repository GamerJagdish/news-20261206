// Sunday 6 December 2026's world news in one image.
// page/front.html is the front page; page/render.mjs turns it into entry.png
// ahead of time with a headless browser. A graded run has no network and no
// browser, so this program checks the stored PNG against the gate's limits
// (a PNG, at most 1024 px a side and 1 MiB) and copies it to the output dir.
// Every run copies the same file, so every run writes the same bytes.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const target = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const LIMIT_BYTES = 1 << 20;
const LIMIT_SIDE = 1024;

const bytes = readFileSync(join(root, "entry.png"));

const MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
if (bytes.length < 33 || !bytes.subarray(0, 8).equals(MAGIC)) {
  throw new Error("entry.png does not start with the PNG signature");
}
if (bytes.toString("latin1", 12, 16) !== "IHDR") {
  throw new Error("entry.png has no IHDR chunk first");
}
const w = bytes.readUInt32BE(16);
const h = bytes.readUInt32BE(20);
if (w < 1 || h < 1 || w > LIMIT_SIDE || h > LIMIT_SIDE) {
  throw new Error(`entry.png is ${w}x${h}; each side must be 1..${LIMIT_SIDE}`);
}
if (bytes.length > LIMIT_BYTES) {
  throw new Error(`entry.png is ${bytes.length} bytes; the limit is ${LIMIT_BYTES}`);
}
// A complete PNG ends with an empty IEND chunk and its CRC.
if (bytes.toString("latin1", bytes.length - 8, bytes.length - 4) !== "IEND") {
  throw new Error("entry.png is cut short: it does not end with IEND");
}

mkdirSync(target, { recursive: true });
const dest = join(target, "entry.png");
writeFileSync(dest, bytes);
console.log(`entry.png -> ${dest}: ${w}x${h}, ${bytes.length} bytes`);
