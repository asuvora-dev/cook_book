// Labels, categories and meals in both languages.
// Route key is "ua" (URL /ua/), HTML lang is "uk".

export type Lang = 'en' | 'ua';
export const LANGS: Lang[] = ['en', 'ua'];
export const htmlLang = (l: Lang) => (l === 'ua' ? 'uk' : 'en');
export const collator = (l: Lang) => new Intl.Collator(l === 'ua' ? 'uk' : 'en');

export function ukForm(n: number, f: [string, string, string]) {
  if (n % 1 !== 0) return f[1];
  const a = n % 10, b = n % 100;
  if (a === 1 && b !== 11) return f[0];
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return f[1];
  return f[2];
}

export const ICONS = {
  'fish-seafood': 'M3 12c3-5 9-6 13-3l5-3v12l-5-3c-4 3-10 2-13-3zM8 11h.01',
  'meat-poultry': 'M15 4a5 5 0 0 1 5 5c0 3-3 5-6 5l-5 5a2 2 0 1 1-3-3l5-5c0-3 1-7 4-7z',
  vegetables: 'M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10ZM2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12',
  soups: 'M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM2 10h20M9 6c0-1 1-2 1-3M14 6c0-1 1-2 1-3',
  'baking-desserts': 'M4 20h16v-8H4zM4 16h16M8 12V9M12 12V8M16 12V9',
  drinks: 'M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 11h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3',
  'moms-recipes': 'M12 20C7 16 3 12.5 3 8.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 9 1.5C21 12.5 17 16 12 20z',
} as const;

export type CategoryKey = keyof typeof ICONS;

// Order here is the order on the Home page.
export const CATEGORIES: { key: CategoryKey; en: string; ua: string }[] = [
  { key: 'fish-seafood', en: 'Fish & seafood', ua: 'Риба та морепродукти' },
  { key: 'meat-poultry', en: 'Meat & poultry', ua: 'М’ясо та птиця' },
  { key: 'vegetables', en: 'Vegetables', ua: 'Овочі' },
  { key: 'soups', en: 'Soups', ua: 'Супи' },
  { key: 'baking-desserts', en: 'Baking & desserts', ua: 'Випічка та десерти' },
  { key: 'drinks', en: 'Drinks', ua: 'Напої' },
  // Mom's handwritten recipes of any type; kept apart from Anna's own (Anna, 2026-12-30).
  { key: 'moms-recipes', en: 'Mom’s Recipes', ua: 'Мамині Рецепти' },
];

export const MEALS = [
  { key: 'breakfast', en: 'Breakfast', ua: 'Сніданок', icon: 'M3 18h18M6 18a6 6 0 0 1 12 0M12 6v3M5 10l2 2M19 10l-2 2' },
  { key: 'lunch', en: 'Lunch', ua: 'Обід', icon: 'M3 11h18a9 9 0 0 1-18 0zM8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4' },
  { key: 'dinner', en: 'Dinner', ua: 'Вечеря', icon: 'M7 3v7a2 2 0 0 0 2 2v9M11 3v7a2 2 0 0 1-2 2M17 3c-2 2-2 6 0 8v10' },
  { key: 'snack', en: 'Snack', ua: 'Перекус', icon: 'M12 7c-3-2-7 0-7 5 0 4 3 9 7 7 4 2 7-3 7-7 0-5-4-7-7-5zM12 7c0-2 1-4 3-4' },
] as const;
export type MealKey = (typeof MEALS)[number]['key'];

export const NOTE_KINDS = [
  { key: 'why', en: 'Why it works', ua: 'Чому це працює', icon: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z' },
  { key: 'tips', en: 'Tips', ua: 'Поради', icon: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6' },
  { key: 'substitutions', en: 'Substitutions', ua: 'Заміни', icon: 'M7 7h11l-3-3M17 17H6l3 3' },
  { key: 'serving', en: 'Serving', ua: 'Подача', icon: 'M3 13h18M5 13a7 7 0 0 1 14 0M12 4v2M2 17h20' },
  { key: 'storage', en: 'Storage', ua: 'Зберігання', icon: 'M6 3h12v18H6zM6 10h12M9 6v2M9 13v3' },
  { key: 'nutrition', en: 'Nutrition', ua: 'Поживність', icon: 'M4 20V10M10 20V4M16 20v-7M2 20h20' },
] as const;

export function duration(sec: number, l: Lang) {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  const L = l === 'ua' ? { h: 'год', m: 'хв', s: 'с' } : { h: 'h', m: 'min', s: 's' };
  const p: string[] = [];
  if (h) p.push(h + ' ' + L.h);
  if (m) p.push(m + ' ' + L.m);
  if (s || !p.length) p.push(s + ' ' + L.s);
  return p.join(' ');
}

export const T = {
  en: {
    title: 'Recipes', siteName: 'Cook Book', langL: 'Language', catL: 'Category', mealL: 'Meal', all: 'All',
    search: 'Search recipes', clearSearch: 'Clear search', filters: 'Filters', close: 'Close', clear: 'Clear',
    clearFilters: 'Clear filters', emptyH: 'Nothing matches', emptyP: 'Try another word or clear the filters.',
    recipes: (n: number) => n + (n === 1 ? ' recipe' : ' recipes'),
    show: (n: number) => 'Show ' + n + (n === 1 ? ' recipe' : ' recipes'),
    offline: 'Offline', tipL: 'Install tip', tipH: 'Add Cook Book to your Home Screen',
    tipA: 'Tap Share', tipB: 'then “Add to Home Screen”. It opens full screen and works offline.', share: 'Share',
    back: 'Back to recipes', active: 'Active', total: 'Total', servings: 'Servings', reset: 'Reset',
    fewer: 'Fewer servings', more: 'More servings', ingredients: 'Ingredients', start: 'Start cooking',
    steps: 'Steps', notes: 'Notes', equipment: 'Equipment', orig: (n: number) => 'Recipe is for ' + n + ' ·',
    ticked: (a: number, b: number) => a + ' of ' + b, stepsN: (n: number) => n + (n === 1 ? ' step' : ' steps'),
    photoLater: 'Full photo loads when online', toTaste: 'to taste',
    extraPhoto: 'Recipe picture', enlarge: 'Enlarge picture',
    // cooking mode
    closeCook: 'Close cooking mode', cooking: 'Cooking mode', begin: 'Start', forStep: 'For this step',
    rowLeft: 'Scroll left', rowRight: 'Scroll right',
    prev: 'Back', next: 'Next', finish: 'Finish', resetTimer: 'Reset timer', startTimer: 'Start timer',
    pause: 'Pause timer', resume: 'Resume timer', tReady: 'Timer', tRunning: 'Running', tPaused: 'Paused', tDone: 'Done',
    timesUp: 'Time’s up', ok: 'OK', nextStep: 'Next step', goStep: 'Go to step', enjoy: 'Enjoy your meal',
    backRecipe: 'Back to recipe', allRecipes: 'All recipes', cleared: 'Ticks and servings are cleared, ready for next time.',
    wakeFail: 'Screen may turn off. Tap it now and then.', step: 'Step', of: 'of',
    // 404
    code: 'Error 404', nfH: 'This recipe isn’t here', nfP: 'The link may be old or mistyped. All your recipes are on the home page.',
  },
  ua: {
    title: 'Рецепти', siteName: 'Cook Book', langL: 'Мова', catL: 'Категорія', mealL: 'Прийом їжі', all: 'Усі',
    search: 'Пошук рецептів', clearSearch: 'Очистити пошук', filters: 'Фільтри', close: 'Закрити', clear: 'Скинути',
    clearFilters: 'Скинути фільтри', emptyH: 'Нічого не знайдено', emptyP: 'Спробуйте інше слово або скиньте фільтри.',
    recipes: (n: number) => n + ' ' + ukForm(n, ['рецепт', 'рецепти', 'рецептів']),
    show: (n: number) => 'Показати ' + n + ' ' + ukForm(n, ['рецепт', 'рецепти', 'рецептів']),
    offline: 'Офлайн', tipL: 'Порада', tipH: 'Додайте Cook Book на початковий екран',
    tipA: 'Натисніть «Поділитися»', tipB: 'потім «На початковий екран». Відкриватиметься на весь екран і без інтернету.', share: 'Поділитися',
    back: 'Назад до рецептів', active: 'Активно', total: 'Загалом', servings: 'Порції', reset: 'Скинути',
    fewer: 'Менше порцій', more: 'Більше порцій', ingredients: 'Інгредієнти', start: 'Почати готувати',
    steps: 'Кроки', notes: 'Нотатки', equipment: 'Обладнання', orig: (n: number) => 'Рецепт на ' + n + ' ·',
    ticked: (a: number, b: number) => a + ' з ' + b, stepsN: (n: number) => n + ' ' + ukForm(n, ['крок', 'кроки', 'кроків']),
    photoLater: 'Фото завантажиться з інтернетом', toTaste: 'за смаком',
    extraPhoto: 'Рецепт на картинці', enlarge: 'Збільшити картинку',
    closeCook: 'Закрити режим готування', cooking: 'Режим готування', begin: 'Почати', forStep: 'Для цього кроку',
    rowLeft: 'Гортати ліворуч', rowRight: 'Гортати праворуч',
    prev: 'Назад', next: 'Далі', finish: 'Завершити', resetTimer: 'Скинути таймер', startTimer: 'Запустити таймер',
    pause: 'Пауза', resume: 'Продовжити', tReady: 'Таймер', tRunning: 'Іде відлік', tPaused: 'Пауза', tDone: 'Готово',
    timesUp: 'Час вийшов', ok: 'Добре', nextStep: 'Наступний крок', goStep: 'До кроку', enjoy: 'Смачного!',
    backRecipe: 'До рецепта', allRecipes: 'Усі рецепти', cleared: 'Позначки й порції скинуто — до наступного разу.',
    wakeFail: 'Екран може згаснути. Торкайтеся його час від часу.', step: 'Крок', of: 'з',
    code: 'Помилка 404', nfH: 'Цього рецепта тут немає', nfP: 'Можливо, посилання застаріле або з помилкою. Усі рецепти — на головній.',
  },
};
