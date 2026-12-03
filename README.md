# Léonie Théberge — portfolio (prototypes)

Three prototype versions of the portfolio site, as asked for in `design-master.txt`.
All three show the same content in French (default) and English; only the experience changes.

| | Folder | Direction |
|---|---|---|
| **A** | `sites/version_a/` | Minimaliste professionnel — a quiet editorial index |
| **B** | `sites/version_b/` | Expérientiel en 3D — « Le mur-parcours », a walk-through exhibition |
| **C** | `sites/version_c/` | Assez ludique — « La table de travail », project cards to drag, stack and tidy, with colour moods |

The root `index.html` is a small chooser that links to the three prototypes.

## Preview locally

The sites are plain static files (no build step), but they use ES modules, so they
must be served over HTTP rather than opened from disk:

```sh
python3 -m http.server 8000
# then open http://localhost:8000/
```

## Hosting (GitHub Pages)

Push to `main`; Pages serves the repository root as is. `.nojekyll` turns Jekyll
processing off so every file is served untouched. Nothing is fetched from another
domain (fonts, three.js and images are all in the repository).

## Structure

```
index.html                 chooser page → the three prototypes
sites/
  shared/
    data/content.js        GENERATED — all the content, FR + EN (do not edit by hand)
    data/site.config.mjs   editorial choices: covers, featured projects, order, merges
    data/translations.en.mjs   English text
    js/lt.js               shared helpers: language, content access, image tags
    js/proto-switch.js     the small “Prototypes A B C” pill (prototype phase only)
    css/brand.css          brand fonts + colour tokens
    fonts/                 WOFF2 subsets of Graphik and Lyon
    img/                   monogram, favicon, portrait, thumbnails (img/t/…), previews
  tools/build-content.mjs  turns the markdown source into content.js + thumbnails
  version_a/  version_b/  version_c/
art/ expositions/ produits/ CV/ photos-leo/ brand/ inspirations/   ← source material (untouched)
```

## Updating the content

The markdown and photo folders at the root stay the single source of truth.
After editing them, regenerate the shared content file:

```sh
node sites/tools/build-content.mjs
```

This needs Node 18+ and ImageMagick (`magick`) for the thumbnails. The script:

- reads `expositions/texte/*.md`, `produits/texte/*.md`, `art/texte/*.md`, `CV/a-propos.md`, `CV/cv.md`;
- matches the photos listed in each file, reads their sizes and writes thumbnails to `sites/shared/img/t/`;
- applies light French typography (apostrophes, non-breaking spaces, en dashes in year ranges);
- merges the English text from `translations.en.mjs` and prints a warning for anything still untranslated;
- writes `sites/shared/data/content.js`.

Paragraphs marked “À valider” in the markdown are left out of the site on purpose.

### Adding a project

1. Add `expositions/texte/<slug>.md` (or `produits/texte/…`) in the same format as the others and put the photos in `…/photos/<slug>/`.
2. Optionally pick its cover image and position in `sites/shared/data/site.config.mjs`.
3. Add its English text under `projects['<slug>']` in `sites/shared/data/translations.en.mjs`.
4. Run the build script.

## Language

French is the default. The toggle stores the choice in `localStorage` (`lt-lang`), and
`?lang=en` / `?lang=fr` in the URL forces a language (handy for sharing an English link).

## Deep links

Each prototype uses hash routes, so every project has a shareable address that works
on GitHub Pages without server configuration, e.g. `sites/version_b/#/projet/retro`.

## Version B notes

- three.js r187 is vendored (minified) in `sites/version_b/vendor/three/`, MIT licence included.
- The page scroll moves the visitor along the wall; clicking a frame walks up to it and opens its label (“cartel”).
- Without WebGL the page falls back to an HTML index with the same labels, so no content is lost.
- `prefers-reduced-motion` turns the camera easing and parallax off.

## Going live with one version

When a direction is chosen:

1. Move that version’s files to the root (or point the root `index.html` at it) and fix the relative `../shared/` paths.
2. Remove the `<script … proto-switch.js>` line from its `index.html`.
3. Remove `<meta name="robots" content="noindex">` from the root page if it is kept.

## To validate before publishing

- **Fonts.** Graphik and Lyon (Commercial Type) are commercial typefaces. Self-hosting them needs a web licence. Note that `brand/fonts/` (the original font files) and `brand/CarteAffaires.indd` are also publicly downloadable once the repository is served by Pages. Removing the `@font-face` rules in `sites/shared/css/brand.css` falls back to system fonts.
- **English text** in `translations.en.mjs` was written for the prototypes and should be reviewed.
- **“Outside the Lines”** (`expositions/texte/outside-the-lines.md`, marked “À compléter”) is treated as the English title of *Sorties des rangs* and merged into it (`merge` in `site.config.mjs`). Remove that line to show it as a separate project.
- **Phone number.** It appears on the business card and in the CV PDF but is not shown on the sites; `CV/a-propos.md` lists e-mail, LinkedIn and Facebook only. The linked CV PDF (December 2022) still contains it.
- **Covers and featured projects** in `site.config.mjs` are a first selection.
