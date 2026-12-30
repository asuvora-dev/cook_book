# Recipes

One folder per recipe. The folder name is the URL: `recipes/pumpkin-soup/` → `/en/pumpkin-soup/` and `/ua/pumpkin-soup/`.
Use lower-case English words joined by `-`.

The step-by-step routine for adding a new recipe (intake, writing, photo, PR, merge) is in [ADDING.md](ADDING.md).

Every recipe needs three files. The build stops with a clear message if one is missing,
a language is missing, or the two languages have a different number of steps.

## recipe.yaml (shared)

```yaml
category: soups            # fish-seafood, meat-poultry, vegetables, soups, baking-desserts, drinks, moms-recipes
meal: [lunch, dinner]      # optional: breakfast, lunch, dinner, snack
servings: 8
active_time: 30            # minutes
total_time: 50             # minutes
added: 2026-12-18          # optional
photo: photo.jpg           # optional, a file in this folder (jpg, png or webp, ~1200 px wide or more)
extra_photo: written.jpg   # optional second picture, shown whole after the steps (e.g. a written recipe card)

ingredients:
  - id: cream              # short name used in step text
    amount: 200            # leave out for "to taste"
    unit: ml               # g kg ml l tsp tbsp cup pcs clove pinch slice can
    en: cooking cream
    ua: вершки для готування
  - id: salt
    unit: tsp
    amount: 1.5
    scale: false           # optional: amount does not change with servings
    en: salt
    ua: сіль
```

Brand names go in the name as a hint: `Petit Beurre biscuits (e.g. Papadopoulos)`.

## en.yaml and ua.yaml (one per language)

```yaml
title: Pumpkin Soup
summary: One or two sentences.
equipment: [Large pot (5 l), Stick blender]   # optional

steps:
  - title: Finish and season
    timer: 3m                # optional: 45s, 3m, 1h 30m
    text: Stir in {cream} cream and {salt} salt.
    uses: [cream, salt]      # optional: what "For this step" lists (default: every {tag} in the text)

notes:                       # all optional
  why: [...]
  tips: [...]
  substitutions: [...]
  serving: [...]
  storage: [...]
  nutrition: [...]
```

`{cream}` shows the amount only ("200 ml"), scaled to the servings. Write the noun yourself after it,
so Ukrainian cases stay right: `{cream} вершків`. `{oil:1}` shows part of an ingredient (1 tbsp of the oil).
