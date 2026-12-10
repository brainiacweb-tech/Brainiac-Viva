// Generates the link-preview image (WhatsApp, X, LinkedIn, Facebook) and the classic favicons.
// Run: node scripts/gen-social.mjs
import sharp from "sharp";
import { readFile, writeFile } from "node:fs/promises";

const tile = await readFile(new URL("../public/icons/icon.svg", import.meta.url));
const png = (size) => sharp(tile, { density: 1024 }).resize(size, size).png().toBuffer();

// ---------- Social share image, 1200x630 ----------
const W = 1200;
const H = 630;
const font = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
const bg = `
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <radialGradient id="glow" cx="78%" cy="0%" r="85%">
      <stop offset="0" stop-color="#6E1630" stop-opacity="0.95"/>
      <stop offset="0.55" stop-color="#3a0d1b" stop-opacity="0.55"/>
      <stop offset="1" stop-color="#121214" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow2" cx="0%" cy="100%" r="60%">
      <stop offset="0" stop-color="#F2A900" stop-opacity="0.10"/>
      <stop offset="1" stop-color="#121214" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="#121214"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  <rect width="${W}" height="${H}" fill="url(#glow2)"/>

  <!-- panel of three examiners, right side -->
  <g transform="translate(815 215)">
    <path d="M-40 250 A 190 190 0 0 1 340 250" fill="none" stroke="#F2A900" stroke-width="10" stroke-linecap="round" opacity="0.9"/>
    ${[0, 1, 2]
      .map((i) => {
        const x = 20 + i * 110;
        const y = i === 1 ? 60 : 110;
        const ring = ["#2f7d6d", "#F2A900", "#4a6fa5"][i];
        return `<circle cx="${x + 30}" cy="${y}" r="44" fill="#1d1d22" stroke="${ring}" stroke-width="6"/>
        <circle cx="${x + 30}" cy="${y - 10}" r="14" fill="#FAF7F2" opacity="0.9"/>
        <path d="M${x + 6} ${y + 26} a24 20 0 0 1 48 0z" fill="#FAF7F2" opacity="0.9"/>`;
      })
      .join("")}
  </g>

  <text x="80" y="300" font-family="${font}" font-size="86" font-weight="700" fill="#FAF7F2">Brainiac <tspan fill="#F2A900">Viva</tspan></text>
  <text x="82" y="368" font-family="${font}" font-size="38" font-weight="600" fill="#FAF7F2">Rehearse your defense</text>
  <text x="82" y="416" font-family="${font}" font-size="38" font-weight="600" fill="#FAF7F2">before the panel does.</text>
  <text x="82" y="478" font-family="${font}" font-size="26" fill="#bdb6ab">AI mock viva panel  ·  Coaching  ·  Honest verdict</text>

  <rect x="80" y="536" width="6" height="34" rx="3" fill="#F2A900"/>
  <text x="100" y="562" font-family="${font}" font-size="24" fill="#d9d2c7">For final-year students and lecturers  ·  A BrainiacTech Hub product</text>
</svg>`;

const logo = await png(132);
await sharp(Buffer.from(bg))
  .composite([{ input: logo, left: 80, top: 80 }])
  .png({ compressionLevel: 9, palette: true, quality: 90 })
  .toFile("public/og-image.png");

// ---------- Favicons ----------
await sharp(await png(32)).toFile("public/icons/icon-32.png");
// favicon.ico holding 16, 32 and 48 px PNGs (the ICO format allows embedded PNGs).
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map(png));
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((s, i) => {
  const e = 6 + i * 16;
  header.writeUInt8(s, e);
  header.writeUInt8(s, e + 1);
  header.writeUInt8(0, e + 2);
  header.writeUInt8(0, e + 3);
  header.writeUInt16LE(1, e + 4);
  header.writeUInt16LE(32, e + 6);
  header.writeUInt32LE(images[i].length, e + 8);
  header.writeUInt32LE(offset, e + 12);
  offset += images[i].length;
});
await writeFile("app/favicon.ico", Buffer.concat([header, ...images]));
console.log("og-image.png, icon-32.png and favicon.ico written");
