// Makes app icons and iOS launch screens from Anna's two master images:
//   assets/pwa/icon-1024.png         (opaque, motif inside the centre 820 px)
//   assets/pwa/splash-1170x2532.png  (390x844 @3x, full-bleed)
// Output goes to public/pwa/ (not committed). Skips work when masters are unchanged.
import fs from 'node:fs';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { DEVICES, splashName } from './devices.mjs';

const ICON = 'assets/pwa/icon-1024.png';
const SPLASH = 'assets/pwa/splash-1170x2532.png';
const OUT = 'public/pwa';
const hash = crypto.createHash('sha1')
  .update(fs.readFileSync(ICON)).update(fs.readFileSync(SPLASH)).update(JSON.stringify(DEVICES)).digest('hex');
const stamp = `${OUT}/.stamp`;
if (fs.existsSync(stamp) && fs.readFileSync(stamp, 'utf8') === hash) {
  console.log('[pwa-assets] up to date');
  process.exit(0);
}
fs.mkdirSync(OUT, { recursive: true });

const icons = [
  ['apple-touch-icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512], ['favicon-32.png', 32],
];
for (const [name, size] of icons) {
  await sharp(ICON).resize(size, size).flatten({ background: '#1E3A2B' }).png().toFile(`${OUT}/${name}`);
}
// Launch screens: cover-crop the master to each phone, centred (SE loses a little top and bottom).
for (const d of DEVICES) {
  await sharp(SPLASH).resize(d.w * d.r, d.h * d.r, { fit: 'cover', position: 'centre' })
    .flatten({ background: '#F1F2F1' }).png({ compressionLevel: 9 }).toFile(`${OUT}/${splashName(d)}`);
}
fs.writeFileSync(stamp, hash);
console.log(`[pwa-assets] made ${icons.length} icons and ${DEVICES.length} launch screens`);
