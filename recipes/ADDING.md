# Adding a recipe

The fixed routine for every new recipe, so each one comes out the same.
Claude follows it; Anna only sends, approves the photo and says "merge".

## 1. Anna sends it

- From laptop or phone, in the Cook Book project chat.
- Any form: link, screenshot(s), Instagram post, PDF or plain text.
- Add your own photo of the dish if you have one.
- Optional: say what you want changed ("no cinnamon", "less sugar", "for 4").

## 2. Claude checks before writing

- If a key fact is missing or unclear (servings, an amount, oven temperature), ask Anna first. Don't guess.
- For small gaps, pick a sensible default and name it in the PR.
- Known taste notes: Anna's moka pot is 2-cup (about 10 g coffee / 100 ml water). More notes go here as we learn them.

## 3. Claude writes the recipe

One folder: `recipes/<slug>/` with `recipe.yaml`, `en.yaml`, `ua.yaml` (format: `recipes/README.md`).

**Folder name (slug)**: short English words, lower case, joined by `-` (e.g. `lemon-chicken`). It becomes the URL and never changes.

**recipe.yaml**
- `category`: exactly one of `fish-seafood`, `meat-poultry`, `vegetables`, `soups`, `baking-desserts`, `drinks`, `moms-recipes`. Dish type beats main ingredient (fish soup → `soups`).
  - `moms-recipes` (Мамині Рецепти) is for recipes from Anna's mom, whatever the dish type. They go only there, never in the other categories. If Anna already has the same dish, add `moms-` to the folder name (`moms-borscht`).
- `meal`: optional, any of `breakfast`, `lunch`, `dinner`, `snack`. Leave out if none fits.
- `servings`, `active_time`, `total_time` (minutes), `added` (today's date), `photo: photo.jpg` if there is one.
- Every ingredient = one number + one unit: `g kg ml l tsp tbsp cup pcs clove pinch slice can`.
  - Convert source units to these (oz → g, sticks of butter → g, "1 lemon" → 1 pcs).
  - Use g / ml for anything weighed; spoons only for small amounts (spices, oil, honey).
  - Round the base amount the way the site rounds: g and ml: under 10 → whole number, 10–100 → steps of 5, 100+ → steps of 10; kg and l: one decimal; spoons and cups in ¼; pieces and cloves in ½.
  - "To taste" = leave `amount` out.
  - `scale: false` for things that should not grow with servings (salt pinch for a sauce, 1 bay leaf, a baking tin, yeast packet if fixed).
- Brand names only as a hint in the name: `Greek yogurt (e.g. Fage)`.
- No source link. No "Changes" field.

**en.yaml + ua.yaml**
- Same number of steps in both, same order. Claude writes both languages itself (natural Ukrainian, not word-for-word).
- Style: simple words, short sentences. Each step has a short title and 1–3 sentences.
- Put a `timer` on every step that has a wait (`45s`, `5m`, `1h 30m`).
- Amounts in steps with tags: `{butter} butter`. Write the noun after the tag so Ukrainian cases stay right: `{butter} вершкового масла`.
- Split an ingredient across steps with `{oil:1}`, `{oil:2}` … The parts must add up to the full amount.
- Add `uses: [...]` when a step uses an ingredient without a tag (bay leaves, the browned beef) or uses a part.
- Notes only where useful: `why`, `tips`, `substitutions`, `serving`, `storage`, `nutrition`.
- No source, no author, no "adapted from".

## 4. Photo

- Anna's own photo first.
- Otherwise Claude makes one with an AI image tool. No stock photos and no photos from other websites.
- It must match the recipe: the right dish, shape and main ingredients, and no main ingredient the recipe doesn't have. Garnish and props may differ.
- Same look every time: light wooden table, speckled cream ceramic (clear glass for cold drinks), soft window light, seen from about 45 degrees. No text, no people.
- Claude sends Anna the photo file. Nothing is used before she says yes.
- Saved in the repo as `recipes/<slug>/photo.jpg`, about 1200 px wide, landscape 4:3 (crop tall photos). Never linked from another site. No credit line needed.
- Second picture (e.g. a card with the written recipe): save it as `written.jpg`, add `extra_photo: written.jpg`. It is shown whole, after the steps, in both languages, so don't crop it to 4:3. First cut off phone screenshot leftovers (status bar, buttons) if no text is lost. Keep it about 1300 px wide so small text stays readable.
- No good photo? Skip it; the page works without one and a photo can be added later.

## 5. Pull request

- Claude runs the build (it stops on a missing language, a step count mismatch or a broken `{tag}`), then opens a PR.
- The code review runs on the PR. Clean → Claude tells Anna. Issues → Claude lists them simply, fixes on Anna's OK, and reviews again until clean.
- Anna opens the Netlify preview link in the PR and checks the recipe on her phone (EN and UA, servings scaler, Start cooking).
- Anna says "merge". Claude never merges without that.

## 6. See it in the app

- A few minutes after the merge the site is live.
- On iPhone: close the Cook Book app fully (swipe it away) and open it again. Pulling to reload is not enough.
