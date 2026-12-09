import sharp from "sharp";
const star = (cx, cy, R, r) => Array.from({ length: 14 }, (_, i) => {
  const rad = i % 2 === 0 ? R : r; const a = (Math.PI * 2 * i) / 14 - Math.PI / 2;
  return `${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`; }).join(" ");
const ring = (cx, cy, rad, n) => Array.from({ length: n }, (_, i) => {
  const a = (Math.PI * 2 * i) / n; const x1 = cx + rad * Math.cos(a), y1 = cy + rad * Math.sin(a);
  const x2 = cx + (rad + 22) * Math.cos(a), y2 = cy + (rad + 22) * Math.sin(a);
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="url(#g)" stroke-width="9" stroke-linecap="round" opacity="${0.45 + 0.55 * ((i % 3) / 2)}"/>`; }).join("");
const svg = (scale, rounded) => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1d5e"/><stop offset="1" stop-color="#130d2e"/></linearGradient>
<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7a3"/><stop offset=".5" stop-color="#f2c14e"/><stop offset="1" stop-color="#c98b1e"/></linearGradient></defs>
<rect width="512" height="512" rx="${rounded ? 110 : 0}" fill="url(#bg)"/>
<g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
${ring(256, 256, 150, 30)}
<polygon points="${star(256, 256, 120, 52)}" fill="url(#g)"/>
<circle cx="256" cy="256" r="34" fill="#130d2e" opacity=".35"/><circle cx="256" cy="256" r="22" fill="#ffe7a3"/>
</g></svg>`;
const out = "public/icons/";
await sharp(Buffer.from(svg(1, true))).resize(512).png().toFile(out + "icon-512.png");
await sharp(Buffer.from(svg(1, true))).resize(192).png().toFile(out + "icon-192.png");
await sharp(Buffer.from(svg(0.72, false))).resize(512).png().toFile(out + "maskable-512.png");
await sharp(Buffer.from(svg(0.85, false))).resize(180).png().toFile(out + "apple-touch-icon.png");
await sharp(Buffer.from(svg(1, true))).resize(48).png().toFile("app/icon.png");
console.log("ok");
