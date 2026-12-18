# Cook Book

Anna's personal recipe site: a phone-first web app (PWA) in English and Ukrainian.
Built with [Astro](https://astro.build) as a static site, hosted on Netlify. Private: `noindex` everywhere.

## Run it

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # makes icons and launch screens, then the site in dist/
npm run preview  # serve dist/ (service worker and offline work here)
```

## Where things are

| Path | What |
|---|---|
| `recipes/<slug>/` | One folder per recipe: `recipe.yaml`, `en.yaml`, `ua.yaml`, optional photo. See [recipes/README.md](recipes/README.md). |
| `src/pages/[lang]/index.astro` | Home: categories, meal filter, search (`?cat=`, `?meal=`, `?q=` in the URL) |
| `src/pages/[lang]/[slug].astro` | Recipe page: servings scaler, ingredient ticks |
| `src/components/Cook.astro`, `src/scripts/recipe.ts` | Cooking mode (`#cook`): one step per screen, timers, screen kept on |
| `src/lib/i18n.ts` | All words in both languages, categories, meals |
| `src/lib/amount.ts` | Units and rounding of scaled amounts |
| `assets/pwa/` | Master app icon (1024) and launch screen (1170×2532). `scripts/pwa-assets.mjs` makes every size. |
| `scripts/sw-template.js` | Service worker. The build fills in the list of files saved for offline. |
| `netlify.toml` | Build, `noindex` header, 404 pages per language |

Routes: `/` picks the last-used language (else the phone's), `/en/…` and `/ua/…` for each page,
`/en/404/`, `/ua/404/`, `/offline/`.

The old plain-HTML pages (`index.html`, `pages/`, `images/`) are kept as they were. They are not part of the new site.

## Deploys

Netlify project `harbour-cook-book`, linked to this repo. Build settings come from `netlify.toml`.
Every pull request gets a preview link; merging into `main` publishes https://harbour-cook-book.netlify.app.
