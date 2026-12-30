// Scaled, rounded amounts. Used at build time and in the browser,
// so it must stay free of Node or DOM imports.

type UkForms = [one: string, few: string, many: string, fraction: string];

export type Unit = 'g' | 'kg' | 'ml' | 'l' | 'tsp' | 'tbsp' | 'cup' | 'pcs' | 'clove' | 'pinch' | 'slice' | 'can';

// en: [one, many]  ua: [one, few, many, fraction]  ('' = no unit word)
// fraction = genitive singular, used for ½, 1½, 2½ …: "1½ зубчика", not "1½ зубчики".
export const UNITS: Record<Unit, { en: string | [string, string]; ua: string | UkForms; round: 'metric' | 'decimal' | 'quarter' | 'half' }> = {
  g: { en: 'g', ua: 'г', round: 'metric' },
  ml: { en: 'ml', ua: 'мл', round: 'metric' },
  kg: { en: 'kg', ua: 'кг', round: 'decimal' },
  l: { en: 'l', ua: 'л', round: 'decimal' },
  tsp: { en: 'tsp', ua: 'ч. л.', round: 'quarter' },
  tbsp: { en: 'tbsp', ua: 'ст. л.', round: 'quarter' },
  cup: { en: ['cup', 'cups'], ua: ['склянка', 'склянки', 'склянок', 'склянки'], round: 'quarter' },
  pcs: { en: '', ua: '', round: 'half' },
  clove: { en: ['clove', 'cloves'], ua: ['зубчик', 'зубчики', 'зубчиків', 'зубчика'], round: 'half' },
  pinch: { en: ['pinch', 'pinches'], ua: ['дрібка', 'дрібки', 'дрібок', 'дрібки'], round: 'half' },
  slice: { en: ['slice', 'slices'], ua: ['скибка', 'скибки', 'скибок', 'скибки'], round: 'half' },
  can: { en: ['can', 'cans'], ua: ['банка', 'банки', 'банок', 'банки'], round: 'half' },
};

export interface Amountable { amount?: number | null; unit?: Unit; scale?: boolean }

const FR: Record<number, string> = { 25: '¼', 50: '½', 75: '¾' };
function frac(v: number, step: number) {
  const r = Math.max(step, Math.round(v / step) * step);
  const w = Math.floor(r + 1e-9);
  const f = FR[Math.round((r - w) * 100)] || '';
  return { n: r, txt: w === 0 ? f || '0' : String(w) + f };
}
function ukForm(n: number, f: UkForms) {
  if (n % 1 !== 0) return f[3];
  const a = n % 10, b = n % 100;
  if (a === 1 && b !== 11) return f[0];
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return f[1];
  return f[2];
}

/** Text for an amount. base = amount from the recipe (or a partial amount), k = servings factor. */
export function formatAmount(base: number, unit: Unit, k: number, lang: 'en' | 'ua'): string {
  const u = UNITS[unit] || UNITS.pcs;
  let v = base * k, n: number, txt: string;
  if (u.round === 'metric') {
    v = v >= 100 ? Math.round(v / 10) * 10 : v >= 10 ? Math.max(5, Math.round(v / 5) * 5) : Math.max(1, Math.round(v));
    n = v; txt = v.toLocaleString(lang === 'ua' ? 'uk-UA' : 'en-US');
  } else if (u.round === 'decimal') {
    n = Math.round(v * 10) / 10;
    // Too small to show as 0.1 kg / 0.1 l: show grams / millilitres instead of "0 kg".
    if (n === 0) return formatAmount(v * 1000, unit === 'kg' ? 'g' : 'ml', 1, lang);
    txt = lang === 'ua' ? String(n).replace('.', ',') : String(n);
  } else {
    const r = frac(v, u.round === 'quarter' ? 0.25 : 0.5); n = r.n; txt = r.txt;
  }
  const word = u[lang];
  if (Array.isArray(word)) {
    const w = lang === 'ua' ? ukForm(n, word as UkForms) : n > 1 ? word[1] : word[0];
    return txt + ' ' + w;
  }
  return word ? txt + ' ' + word : txt;
}
