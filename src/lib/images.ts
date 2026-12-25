import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';

/** Card photo: 400 px wide (spec: ~20 KB, precached for offline). */
export async function cardImage(src: ImageMetadata) {
  const [avif, webp] = await Promise.all([
    getImage({ src, width: 400, height: 300, fit: 'cover', format: 'avif', quality: 60 }),
    getImage({ src, width: 400, height: 300, fit: 'cover', format: 'webp', quality: 70 }),
  ]);
  return { avif: avif.src, webp: webp.src };
}

/** Optional second picture on the recipe page: uncropped, one size, so the page and the
 *  enlarged view share one file and both work offline once it is saved. */
export async function extraImage(src: ImageMetadata) {
  const width = Math.min(1400, src.width);
  const [avif, webp] = await Promise.all([
    getImage({ src, width, format: 'avif', quality: 60 }),
    getImage({ src, width, format: 'webp', quality: 80 }),
  ]);
  return { avif: avif.src, webp: webp.src, width, height: Math.round((src.height * width) / src.width) };
}

/** Recipe page photo: 800 and 1200 px (cached on first view). */
export async function heroImage(src: ImageMetadata) {
  const widths = [800, 1200].filter((w) => w <= src.width || w === 800);
  const make = (format: 'avif' | 'webp') => Promise.all(widths.map(async (w) => {
    const img = await getImage({ src, width: Math.min(w, src.width), format, quality: format === 'avif' ? 60 : 75 });
    return `${img.src} ${Math.min(w, src.width)}w`;
  }));
  const [avif, webp] = await Promise.all([make('avif'), make('webp')]);
  return { avif: avif.join(', '), webp: webp.join(', '), fallback: webp[webp.length - 1].split(' ')[0] };
}
