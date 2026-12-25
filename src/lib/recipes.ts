// Loads every recipe from /recipes/<slug>/ at build time and checks it.
// A broken or half-translated recipe stops the build with a clear message.
import fs from 'node:fs';
import path from 'node:path';
import { load as loadYaml } from 'js-yaml';
import type { ImageMetadata } from 'astro';
import { CATEGORIES, MEALS, NOTE_KINDS, type CategoryKey, type Lang, type MealKey } from './i18n';
import { UNITS, type Unit } from './amount';

export interface Ingredient { id: string; amount: number | null; unit: Unit; scale: boolean; en: string; ua: string }
export type Seg = { t: string } | { ing: string; q: number };
export interface Step { title: string; timer: number; segs: Seg[]; uses: string[] }
export interface LangData {
  title: string; summary: string; equipment: string[]; steps: Step[];
  notes: { key: string; items: string[] }[];
}
export interface Recipe {
  slug: string; category: CategoryKey; meal: MealKey[]; servings: number;
  activeTime: number; totalTime: number; added?: string;
  photo?: ImageMetadata; extraPhoto?: ImageMetadata; ingredients: Ingredient[]; en: LangData; ua: LangData;
}

const ROOT = path.resolve(process.cwd(), 'recipes');
const photos = import.meta.glob<{ default: ImageMetadata }>('/recipes/*/*.{jpg,jpeg,png,webp,avif}', { eager: true });

class RecipeError extends Error {}
const fail = (slug: string, msg: string): never => { throw new RecipeError(`Recipe "${slug}": ${msg}`); };

function readYaml(slug: string, file: string): any {
  const p = path.join(ROOT, slug, file);
  if (!fs.existsSync(p)) fail(slug, `missing ${file} (every recipe needs recipe.yaml, en.yaml and ua.yaml)`);
  try { return loadYaml(fs.readFileSync(p, 'utf8')) ?? {}; }
  catch (e) { return fail(slug, `${file} is not valid YAML: ${(e as Error).message}`); }
}

/** "25m", "1h 30m", "45s", "90" (minutes) -> seconds */
export function parseTimer(v: unknown, slug: string): number {
  if (v === undefined || v === null || v === '') return 0;
  if (typeof v === 'number') return Math.round(v * 60);
  const s = String(v).trim();
  const m = s.match(/^(?:(\d+)\s*h)?\s*(?:(\d+)\s*m(?:in)?)?\s*(?:(\d+)\s*s)?$/);
  if (!m || !s) return fail(slug, `timer "${s}" not understood. Use e.g. 25m, 1h 30m, 45s`);
  return (+(m[1] || 0)) * 3600 + (+(m[2] || 0)) * 60 + (+(m[3] || 0));
}

function parseText(text: string, ids: Set<string>, slug: string, where: string): Seg[] {
  const out: Seg[] = []; const re = /\{([\w-]+)(?::([\d.,/]+))?\}/g; let last = 0; let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ t: text.slice(last, m.index) });
    if (!ids.has(m[1])) fail(slug, `${where} uses {${m[1]}} but there is no ingredient with id "${m[1]}"`);
    let q = NaN;
    if (m[2]) {
      const raw = m[2].replace(',', '.');
      q = raw.includes('/') ? +raw.split('/')[0] / +raw.split('/')[1] : +raw;
      if (!(q > 0) || !isFinite(q)) fail(slug, `${where}: partial amount in ${m[0]} must be a number above 0`);
    }
    out.push({ ing: m[1], q });
    last = re.lastIndex;
  }
  if (last < text.length) out.push({ t: text.slice(last) });
  // Anything left with { or } is a broken tag, e.g. {oil: 1} or {oil:½}. Stop instead of showing it raw.
  for (const g of out) {
    if ('t' in g && /[{}]/.test(g.t)) {
      const bad = (g.t.match(/\{[^}]*\}?|\}/) || ['{'])[0];
      fail(slug, `${where}: broken amount tag "${bad}". Write {id} or {id:N} with no spaces; N is a number like 1, 0.5 or 1/2`);
    }
  }
  return out;
}

function loadLang(slug: string, lang: Lang, ids: Set<string>, noAmount: Set<string>, stepCount?: number): LangData {
  const file = `${lang}.yaml`;
  const d = readYaml(slug, file);
  if (!d.title) fail(slug, `${file} has no title`);
  if (!Array.isArray(d.steps) || !d.steps.length) fail(slug, `${file} has no steps`);
  if (stepCount !== undefined && d.steps.length !== stepCount)
    fail(slug, `en.yaml has ${stepCount} steps but ${file} has ${d.steps.length}. Both languages need the same steps.`);
  const knownNotes = NOTE_KINDS.map((n) => n.key as string);
  const notes = Object.entries(d.notes || {}).map(([key, items]) => {
    if (!knownNotes.includes(key)) fail(slug, `${file}: unknown note type "${key}". Use: ${knownNotes.join(', ')}`);
    const list = Array.isArray(items) ? items : [items];
    list.forEach((x) => typeof x === 'string' || fail(slug, `${file}: a "${key}" note is not plain text. Put it in quotes if it has ": " in it`));
    return { key, items: list.map(String) };
  });
  notes.sort((a, b) => knownNotes.indexOf(a.key) - knownNotes.indexOf(b.key));
  return {
    title: String(d.title), summary: String(d.summary || ''),
    equipment: (d.equipment || []).map(String),
    steps: d.steps.map((s: any, i: number) => {
      if (!s?.text) fail(slug, `${file} step ${i + 1} has no text`);
      const uses = (s.uses || []).map(String);
      uses.forEach((u: string) => ids.has(u) || fail(slug, `${file} step ${i + 1} uses "${u}" which is not an ingredient id`));
      const segs = parseText(String(s.text), ids, slug, `${file} step ${i + 1}`);
      segs.forEach((g) => {
        if ('ing' in g && isNaN(g.q) && noAmount.has(g.ing))
          fail(slug, `${file} step ${i + 1}: {${g.ing}} has no amount to show. Write the words in the text instead, or give a part like {${g.ing}:1}`);
      });
      return { title: String(s.title || ''), timer: parseTimer(s.timer, slug), segs, uses };
    }),
    notes,
  };
}

function loadRecipe(slug: string): Recipe {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) fail(slug, 'folder name must be lower-case English words joined by "-"');
  const r = readYaml(slug, 'recipe.yaml');
  const cats = CATEGORIES.map((c) => c.key as string);
  if (!cats.includes(r.category)) fail(slug, `category "${r.category}" is not one of: ${cats.join(', ')}`);
  const meals = MEALS.map((m) => m.key as string);
  const meal = (r.meal ? (Array.isArray(r.meal) ? r.meal : [r.meal]) : []).map(String);
  meal.forEach((m: string) => meals.includes(m) || fail(slug, `meal "${m}" is not one of: ${meals.join(', ')}`));
  if (!(r.servings > 0)) fail(slug, 'servings must be a number above 0');
  if (!Array.isArray(r.ingredients) || !r.ingredients.length) fail(slug, 'no ingredients');
  const ids = new Set<string>();
  const ingredients: Ingredient[] = r.ingredients.map((i: any, n: number) => {
    const where = `ingredient ${n + 1}`;
    if (!i?.id) fail(slug, `${where} has no id`);
    if (ids.has(i.id)) fail(slug, `ingredient id "${i.id}" is used twice`);
    ids.add(String(i.id));
    if (!i.en || !i.ua) fail(slug, `ingredient "${i.id}" needs both en and ua names`);
    const unit = (i.unit ?? 'pcs') as Unit;
    if (!UNITS[unit]) fail(slug, `ingredient "${i.id}": unknown unit "${unit}". Use: ${Object.keys(UNITS).join(', ')}`);
    const amount = i.amount === undefined || i.amount === null ? null : Number(i.amount);
    if (amount !== null && !(amount > 0)) fail(slug, `ingredient "${i.id}": amount must be a number`);
    return { id: String(i.id), amount, unit, scale: i.scale !== false, en: String(i.en), ua: String(i.ua) };
  });
  const noAmount = new Set(ingredients.filter((i) => i.amount === null).map((i) => i.id));
  const en = loadLang(slug, 'en', ids, noAmount);
  const ua = loadLang(slug, 'ua', ids, noAmount, en.steps.length);
  const findPhoto = (field: 'photo' | 'extra_photo'): ImageMetadata | undefined => {
    if (!r[field]) return undefined;
    const key = `/recipes/${slug}/${r[field]}`;
    if (!photos[key]) fail(slug, `${field} "${r[field]}" not found in the recipe folder`);
    return photos[key].default;
  };
  return {
    slug, category: r.category, meal: meal as MealKey[], servings: Number(r.servings),
    activeTime: Number(r.active_time || 0), totalTime: Number(r.total_time || r.active_time || 0),
    added: r.added ? String(r.added instanceof Date ? r.added.toISOString().slice(0, 10) : r.added) : undefined,
    photo: findPhoto('photo'), extraPhoto: findPhoto('extra_photo'), ingredients, en, ua,
  };
}

let cache: Recipe[] | null = null;
export function getRecipes(): Recipe[] {
  if (cache) return cache;
  const slugs = fs.readdirSync(ROOT, { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith('_')).map((d) => d.name);
  cache = slugs.map(loadRecipe);
  return cache;
}
