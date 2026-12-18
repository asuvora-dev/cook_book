// Astro integration: after the build, writes dist/sw.js with the list of files to save for offline.
// Saved at install: every page, styles, scripts, fonts (Latin + Cyrillic), icons, card photos.
// Big recipe photos are saved the first time they are seen (up to 200, oldest dropped).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

export function serviceWorker() {
  return {
    name: 'cook-book-service-worker',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const files = walk(root);
        const url = (f) => '/' + path.relative(root, f).split(path.sep).join('/');
        const pages = [], assets = [];
        for (const f of files) {
          const u = url(f);
          if (u.endsWith('/index.html')) pages.push(u.slice(0, -'index.html'.length));
          else if (u.endsWith('.html')) pages.push(u);
          else if (/^\/_astro\/.*\.(css|js)$/.test(u)) assets.push(u);
          else if (/^\/_astro\/.*\.woff2$/.test(u) && /-(latin|cyrillic)-\d/.test(u)) assets.push(u);
          else if (/^\/(pwa\/(icon-192|apple-touch-icon|favicon-32)\.png|img\/.*|manifest\.webmanifest)$/.test(u)) assets.push(u);
        }
        // Card photos: every image the Home pages show.
        const cards = new Set();
        for (const p of ['en/index.html', 'ua/index.html']) {
          const html = fs.readFileSync(path.join(root, p), 'utf8');
          for (const m of html.matchAll(/\/_astro\/[^"'\s,]+\.(?:avif|webp|jpg|png)/g)) cards.add(m[0]);
        }
        const precache = [...pages.sort(), ...assets.sort(), ...[...cards].sort()];
        const tpl = fs.readFileSync(new URL('./sw-template.js', import.meta.url), 'utf8');
        const hash = crypto.createHash('sha1').update(tpl);
        for (const u of precache) {
          const f = path.join(root, u.endsWith('/') ? u + 'index.html' : u);
          if (fs.existsSync(f)) hash.update(u).update(fs.readFileSync(f));
        }
        const version = hash.digest('hex').slice(0, 12);
        fs.writeFileSync(path.join(root, 'sw.js'),
          tpl.replace('__VERSION__', version).replace('__PRECACHE__', JSON.stringify(precache)));
        logger.info(`sw.js ${version}: ${pages.length} pages, ${assets.length} assets, ${cards.size} card photos`);
      },
    },
  };
}
