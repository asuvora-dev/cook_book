// Recipe page: servings scaler, ingredient ticks, photo fallback and cooking mode.
import { formatAmount, type Unit } from '../lib/amount';

type Ing = { a: number | null; u: Unit; s: boolean };
type Data = {
  slug: string; lang: 'en' | 'ua'; servings: number; ing: Record<string, Ing>; order: string[];
  steps: { title: string; timer: number }[];
  t: Record<string, string> & { durations: string[] };
};
type Timer = { st: 'running' | 'paused' | 'done' | 'over'; end?: number; left: number };

const data: Data = JSON.parse(document.getElementById('recipe-data')!.textContent!);
const t = data.t;
const n = data.steps.length;
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));

// Even reading window.localStorage throws when the browser blocks site storage,
// so the storage object is looked up inside the try. Without storage the page still works, it just forgets.
type Where = 'local' | 'session';
const area = (w: Where): Storage => (w === 'local' ? window.localStorage : window.sessionStorage);
const store = {
  get<T>(k: string, w: Where = 'local'): T | null { try { return JSON.parse(area(w).getItem(k) || 'null'); } catch { return null; } },
  set(k: string, v: unknown, w: Where = 'local') { try { area(w).setItem(k, JSON.stringify(v)); } catch { /* blocked or full */ } },
  del(k: string, w: Where = 'local') { try { area(w).removeItem(k); } catch { /* blocked */ } },
};

// ---------- servings and ticks (kept per recipe until Reset or Finish) ----------
const RKEY = 'cb-r-' + data.slug;
const saved = store.get<{ servings?: number; ticks?: string[] }>(RKEY) || {};
let servings = saved.servings && saved.servings > 0 ? saved.servings : data.servings;
let ticks = new Set((saved.ticks || []).filter((id) => id in data.ing));

function save() {
  if (servings === data.servings && !ticks.size) store.del(RKEY);
  else store.set(RKEY, { servings, ticks: [...ticks] });
}
function renderAmounts() {
  const k = servings / data.servings;
  $$('.amt').forEach((el) => {
    const ing = data.ing[el.dataset.ing!];
    if (!ing) return;
    const base = el.dataset.q ? Number(el.dataset.q) : ing.a ?? 0;
    el.textContent = formatAmount(base, ing.u, ing.s ? k : 1, data.lang);
  });
  $$('[data-servings]').forEach((o) => { o.textContent = String(servings); });
  $$<HTMLButtonElement>('[data-dec]').forEach((b) => { b.disabled = servings <= 1; });
  $$('[data-orig]').forEach((o) => { o.hidden = servings === data.servings; });
}
function renderTicks() {
  $$<HTMLInputElement>('[data-tick]').forEach((c) => { c.checked = ticks.has(c.dataset.tick!); });
  $('#tick-line').textContent = `${ticks.size} ${t.of} ${data.order.length}`;
  $('#reset-ticks').hidden = ticks.size === 0;
}
document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-dec],[data-inc],[data-reset-serv]');
  if (!b) return;
  if (b.hasAttribute('data-dec')) servings = Math.max(1, servings - 1);
  else if (b.hasAttribute('data-inc')) servings = Math.min(99, servings + 1);
  else servings = data.servings;
  renderAmounts(); save();
});
document.addEventListener('change', (e) => {
  const c = e.target as HTMLInputElement;
  if (!c.dataset?.tick) return;
  if (c.checked) ticks.add(c.dataset.tick); else ticks.delete(c.dataset.tick);
  renderTicks(); save();
});
$('#reset-ticks').addEventListener('click', () => { ticks.clear(); renderTicks(); save(); });
renderAmounts();
renderTicks();

// Back keeps the Home filters and scroll when we came from Home.
$('#back').addEventListener('click', (e) => {
  try {
    const ref = new URL(document.referrer);
    if (ref.origin === location.origin && ref.pathname === `/${data.lang}/` && history.length > 1) { e.preventDefault(); history.back(); }
  } catch { /* no referrer */ }
});

// Big photo not saved and no internet: keep the blurred small photo and say so.
function photoFallback(img: HTMLImageElement | null, onFail: () => void) {
  if (!img) return;
  const check = () => { if (img.complete && img.naturalWidth === 0) onFail(); };
  img.addEventListener('error', onFail);
  if (img.complete) check();
}
const heroImg = document.querySelector<HTMLImageElement>('#hero-pic img');
photoFallback(heroImg, () => { $('#hero-pic').hidden = true; $('#ph-later').hidden = false; });
const stImg = document.querySelector<HTMLImageElement>('.st-photo img');
photoFallback(stImg, () => { if (stImg!.dataset.thumb && stImg!.src.indexOf(stImg!.dataset.thumb) < 0) stImg!.src = stImg!.dataset.thumb; });


// ---------- second picture (only some recipes have one) ----------
const extraFull = document.querySelector<HTMLDialogElement>('#extra-full');
if (extraFull) {
  const open = $('#extra-open');
  photoFallback($<HTMLImageElement>('img', open), () => { open.hidden = true; $('#extra-later').hidden = false; });
  open.addEventListener('click', () => { extraFull.showModal(); document.documentElement.style.overflow = 'hidden'; });
  $('#extra-close').addEventListener('click', () => extraFull.close());
  // Cooking mode locks page scroll too: leave the lock alone if it opened meanwhile.
  extraFull.addEventListener('close', () => { if (cook.hidden) document.documentElement.style.overflow = ''; });
}

// ---------- cooking mode ----------
const CKEY = 'cb-cook-' + data.slug;
const cook = $('#cook');
type CookState = { screen: 'start' | 'step' | 'finish'; step: number; timers: Record<number, Timer> };
let cs: CookState = { screen: 'start', step: 1, timers: {} };
const restored = store.get<CookState>(CKEY, 'session');
if (restored && restored.step >= 1 && restored.step <= n) cs = restored;
let openedHere = false;
let loop = 0;

const now = () => Date.now();
const remaining = (x: Timer) => x.st === 'running' ? Math.max(0, Math.ceil(((x.end || 0) - now()) / 1000)) : x.left;
const mmss = (s: number) => (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + String(Math.floor((s % 3600) / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
const persist = () => store.set(CKEY, cs, 'session');

function show(screen: CookState['screen']) {
  cs.screen = screen;
  $$('[data-screen]', cook).forEach((s) => { s.hidden = s.dataset.screen !== screen; });
  if (screen === 'step') renderStep();
  persist();
}
function go(step: number) {
  cs.step = Math.min(n, Math.max(1, step));
  show('step');
  $('#a-body').scrollTop = 0;
}
function renderStep() {
  const step = cs.step;
  $$('[data-cstep]', cook).forEach((el) => { el.hidden = Number(el.dataset.cstep) !== step; });
  $$('.bars span', cook).forEach((b, i) => b.classList.toggle('on', i < step));
  $('#step-of').textContent = `${t.step} ${step} ${t.of} ${n}`;
  $('#prev').hidden = step === 1;
  $('#next-label').textContent = step === n ? t.finish : t.next;
  renderTimers();
}

function renderTimers() {
  // Timer card for the current step
  const step = cs.step;
  const full = data.steps[step - 1].timer;
  const tm = $('#tm');
  tm.hidden = !full;
  if (full) {
    const x = cs.timers[step];
    const st = x ? x.st : 'ready';
    const left = x ? remaining(x) : full;
    tm.classList.toggle('run', st === 'running');
    $('#tm-label').textContent = st === 'running' ? t.tRunning : st === 'paused' ? t.tPaused : st === 'ready' ? t.tReady : t.tDone;
    $('.tm-check', tm).hidden = !(st === 'done' || st === 'over');
    $('#tm-digits').textContent = mmss(left);
    $('.i-play', tm).hidden = st === 'running';
    $('.i-pause', tm).hidden = st !== 'running';
    $('#tm-act').setAttribute('aria-label', st === 'running' ? t.pause : st === 'paused' ? t.resume : t.startTimer);
    ($('#tm-reset') as HTMLButtonElement).disabled = st === 'ready';
  }
  // Chips for timers on other steps
  const chips = $('#timer-chips');
  const keys = Object.keys(cs.timers).map(Number).filter((i) => i !== step && cs.timers[i].st !== 'over').sort((a, b) => a - b);
  const html = keys.map((i) => {
    const x = cs.timers[i];
    const label = `${t.step} ${i} · ${x.st === 'done' ? t.tDone : mmss(remaining(x))}`;
    return `<button type="button" data-chip="${i}" class="${x.st === 'running' ? 'run' : ''}" aria-label="${t.goStep} ${i}"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 9v4l2.5 2M9 2h6"/></svg><span>${label}</span></button>`;
  }).join('');
  if (chips.innerHTML !== html) chips.innerHTML = html;
  // Alert for the first finished timer
  const done = Object.keys(cs.timers).map(Number).filter((i) => cs.timers[i].st === 'done').sort((a, b) => a - b)[0];
  const alert = $('#alert');
  if (done) {
    $('#alert-line').textContent = `${data.steps[done - 1].title} · ${t.durations[done - 1]}`;
    $('#alert-go').textContent = done === step ? (step === n ? t.finish : t.nextStep) : `${t.goStep} ${done}`;
    $('#alert-go').dataset.step = String(done);
    if (alert.hidden) { alert.hidden = false; $('#alert-scrim').hidden = false; $('#alert-go').focus(); }
  } else if (!alert.hidden) { alert.hidden = true; $('#alert-scrim').hidden = true; }
}

// Sound: iOS only allows audio from inside a finished tap (touchend/click, not touchstart),
// and after a screen lock it parks the context in "interrupted". So every tap re-checks it,
// and anything other than "running" is resumed.
let audio: AudioContext | null = null;
const hasTimers = data.steps.some((st) => st.timer > 0);
function unlockAudio() {
  if (!hasTimers) return; // a recipe that can never ring shouldn't take over the user's audio
  try {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!audio && AC) audio = new AC();
    if (!audio || audio.state === 'running') return;
    audio.resume().catch(() => {});
    // A silent one-sample sound inside the tap is what really unlocks iOS.
    const src = audio.createBufferSource();
    src.buffer = audio.createBuffer(1, 1, 22050);
    src.connect(audio.destination); src.start(0);
  } catch { /* no audio */ }
}
let lastRing = 0;
function ring() {
  if (now() - lastRing < 2500) return;
  lastRing = now();
  try { navigator.vibrate?.([200, 120, 200]); } catch { /* no vibration */ }
  if (!audio) return;
  // Parked (locked screen, other app): don't queue beeps at a frozen clock, they would all
  // play at once later. Ask to resume once, and beep as soon as it runs if a timer still rings.
  if (audio.state !== 'running') {
    if (!resuming) {
      resuming = true;
      audio.resume().then(() => {
        resuming = false;
        if (audio!.state === 'running' && Object.values(cs.timers).some((x) => x.st === 'done')) { lastRing = now(); beep(); }
      }, () => { resuming = false; });
    }
    return;
  }
  beep();
}
let resuming = false;
function beep() {
  if (!audio) return;
  const t0 = audio.currentTime;
  [0, 0.35, 0.7].forEach((d) => {
    const o = audio!.createOscillator(), g = audio!.createGain();
    o.type = 'sine'; o.frequency.value = 880;
    g.gain.setValueAtTime(0.0001, t0 + d);
    g.gain.exponentialRampToValueAtTime(0.4, t0 + d + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.25);
    o.connect(g).connect(audio!.destination); o.start(t0 + d); o.stop(t0 + d + 0.3);
  });
}

// Timers keep counting while cooking mode is closed (e.g. reading the notes) and after a reload.
// When one ends with cooking mode closed, cooking mode opens again to show the time's-up alert.
function tick() {
  let changed = false;
  for (const k of Object.keys(cs.timers)) {
    const x = cs.timers[+k];
    if (x.st === 'running' && remaining(x) === 0) { cs.timers[+k] = { st: 'done', left: 0 }; changed = true; }
  }
  if (changed) persist();
  const anyDone = Object.values(cs.timers).some((x) => x.st === 'done');
  if (anyDone && (!cook.hidden || changed)) ring();
  if (cook.hidden) {
    if (changed && anyDone) { cs.screen = 'step'; openedHere = true; location.hash = 'cook'; }
    else ensureLoop();
    return;
  }
  if (cs.screen === 'step') renderTimers();
}
function ensureLoop() {
  const need = !cook.hidden || Object.values(cs.timers).some((x) => x.st === 'running');
  if (need && !loop) loop = window.setInterval(tick, 250);
  else if (!need && loop) { clearInterval(loop); loop = 0; }
}

$('#tm-act').addEventListener('click', () => {
  unlockAudio();
  const step = cs.step, full = data.steps[step - 1].timer;
  const x = cs.timers[step];
  if (x && x.st === 'running') cs.timers[step] = { st: 'paused', left: remaining(x) };
  else if (!x || x.st === 'done' || x.st === 'over') cs.timers[step] = { st: 'running', left: full, end: now() + full * 1000 };
  else cs.timers[step] = { st: 'running', left: x.left, end: now() + x.left * 1000 };
  persist(); renderTimers();
});
$('#tm-reset').addEventListener('click', () => { delete cs.timers[cs.step]; persist(); renderTimers(); });
$('#timer-chips').addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-chip]');
  if (b) go(Number(b.dataset.chip));
});
$('#alert-go').addEventListener('click', () => {
  const s = Number($('#alert-go').dataset.step);
  cs.timers[s] = { st: 'over', left: 0 };
  if (s === cs.step) { if (s === n) finish(); else go(s + 1); } else go(s);
});
$('#alert-ok').addEventListener('click', () => {
  const s = Number($('#alert-go').dataset.step);
  cs.timers[s] = { st: 'over', left: 0 }; persist(); renderTimers();
});
$('#prev').addEventListener('click', () => go(cs.step - 1));
$('#next').addEventListener('click', () => (cs.step === n ? finish() : go(cs.step + 1)));
$$('[data-go]', cook).forEach((b) => b.addEventListener('click', () => { unlockAudio(); go(Number(b.dataset.go)); }));

function finish() {
  servings = data.servings; ticks.clear(); store.del(RKEY);
  renderAmounts(); renderTicks();
  cs = { screen: 'finish', step: 1, timers: {} };
  show('finish');
  store.del(CKEY, 'session');
}

// Keep the screen on while cooking (installed app on iOS 18.4+, most browsers).
let lock: any = null;
async function wake() {
  const fail = (v: boolean) => { $('#wake-fail').hidden = !v; };
  // A hidden tab can't hold the screen on; ask again when it is visible (visibilitychange), don't warn.
  if (document.visibilityState !== 'visible') return;
  if (!('wakeLock' in navigator)) return fail(true);
  try {
    lock = await (navigator as any).wakeLock.request('screen');
    fail(false);
    lock.addEventListener('release', () => { lock = null; });
  } catch { fail(true); }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (!cook.hidden && !lock) wake();
  tick();
});

function openCook() {
  if (!cook.hidden) return;
  if (cs.screen === 'finish') cs = { screen: 'start', step: 1, timers: {} };
  cook.hidden = false;
  extraFull?.close(); // a finished timer can open cooking mode; the picture would cover its alert
  document.documentElement.style.overflow = 'hidden';
  show(cs.screen);
  wake();
  ensureLoop();
  if ($('#alert').hidden) $('[data-close-cook]', $(`[data-screen="${cs.screen}"]`, cook)).focus();
}
function hideCook() {
  if (cook.hidden) return;
  cook.hidden = true;
  document.documentElement.style.overflow = '';
  if (lock) { lock.release().catch(() => {}); lock = null; }
  if (cs.screen === 'finish') { cs = { screen: 'start', step: 1, timers: {} }; store.del(CKEY, 'session'); }
  ensureLoop();
  $('#start-cooking').focus();
}
function closeCook() {
  if (openedHere) { openedHere = false; history.back(); }
  else { history.replaceState(null, '', location.pathname + location.search); hideCook(); }
}
$('#start-cooking').addEventListener('click', () => { openedHere = true; unlockAudio(); });
$$('[data-close-cook]', cook).forEach((b) => b.addEventListener('click', closeCook));
document.addEventListener('keydown', (e) => {
  if (cook.hidden || cs.screen !== 'step' || !$('#alert').hidden) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); $<HTMLButtonElement>('#next').click(); }
  if (e.key === 'ArrowLeft' && cs.step > 1) { e.preventDefault(); go(cs.step - 1); }
});
const sync = () => (location.hash === '#cook' ? openCook() : hideCook());
addEventListener('hashchange', sync);
sync();
ensureLoop();
// After a reload or a screen lock, sound only comes back after a new tap, so every tap tries to unlock it.
// Only while a timer is running or ringing (starting a timer unlocks directly): creating audio on any tap would pause the user's music on iPhone.
const unlockIfCooking = () => { if (Object.values(cs.timers).some((x) => x.st === 'running' || x.st === 'done')) unlockAudio(); };
document.addEventListener('touchend', unlockIfCooking, { capture: true, passive: true });
document.addEventListener('click', unlockIfCooking, true);
