// Generates PNG icons from the SVG mark. Run: node scripts/gen-icons.mjs
import sharp from "sharp";
import { readFile } from "node:fs/promises";

const tile = await readFile(new URL("../public/icons/icon.svg", import.meta.url));
const render = (size) => sharp(tile, { density: 1024 }).resize(size, size).png();

for (const size of [192, 512]) await render(size).toFile(`public/icons/icon-${size}.png`);
await render(1024).toFile("public/brand/logo-icon-1024.png");

// Full-bleed maroon versions: the OS applies its own mask/rounding.
// Maskable (Android): mark inside the 80% safe zone. Apple touch icon: no transparent corners.
const fullBleed = async (size, markScale, file) => {
  const inner = await sharp(tile, { density: 1024 }).resize(Math.round(size * markScale)).png().toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: "#6E1630" } })
    .composite([{ input: inner, gravity: "center" }])
    .png()
    .toFile(file);
};
await fullBleed(512, 0.8, "public/icons/icon-maskable-512.png");
await fullBleed(180, 0.92, "public/icons/apple-touch-icon.png");

// Preview sheet for eyeballing small sizes (not shipped)
const sizes = [16, 32, 48, 64, 128];
const parts = await Promise.all(sizes.map((s) => render(s).toBuffer()));
let x = 16;
const composite = parts.map((input, i) => { const o = { input, left: x, top: 80 - sizes[i] / 2 }; x += sizes[i] + 24; return o; });
await sharp({ create: { width: x, height: 160, channels: 4, background: "#121214" } }).composite(composite).png().toFile(process.argv[2] ?? "icon-preview.png");
console.log("icons written");
