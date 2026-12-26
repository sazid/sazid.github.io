# Site redesign: layer map

Date: 2026-12-26
Replaces the look described in `2026-08-02-site-redesign-design.md`.

## Goal

The home page shows the AI and systems work first. A drawing of the layers around
an AI model explains how the topics fit together, then each layer links to
something that was built.

## Limits to keep

| What | Limit |
|---|---|
| JavaScript | Home page only, for the zoom: under 10 KB, no library. Everything works without it |
| Requests to other sites | None on the home page. On the Work page, only diagrams and recordings do, and only when opened |
| Home page size | Under 200 KB with all pictures |
| Fonts | One 34 KB file for text. JetBrains Mono loads only where there is code |
| Text contrast | 4.5:1 or better, light and dark |
| Smallest width | 320px with no sideways scroll |

The site is static files on GitHub Pages, so there is no server to scale. Build
time grows with the number of posts and projects.

## Where content lives

Data flows one way: `_data` files, then includes, then pages. Pages hold no facts
that a data file already has.

| File | Holds | Used by |
|---|---|---|
| `_data/home.yml` | Tagline and which products to show | Home, `profile.json`, `llms.txt` |
| `_data/map.yml` | The layer map: 10 layers and their topics | Home, `map.html`, `profile.json`, `llms.txt` |
| `_data/products.yml` | Product names, links, pictures | Home, Work, `profile.json` |
| `_data/projects.yml` | All projects, newest first | Work, `profile.json` |
| `_data/resume.yml` | CV | CV, `profile.json` |
| `_data/profile.yml` | Name, role, contact | `profile.json` |

A project with "2026" in `period` is shown in full on the Work page. The others
show a summary, and the rest opens with "More". Screenshots are always shown.

To add one, save a WebP under 60 KB in `assets/images/work/`, then add a
`screenshot` with its size and `alt` text to the project's `showcase`.

## Zoom

A click on the drawing opens a layer, and a click in a layer opens a topic. The
part of the address after `#` is the only state, for example `/#memory-notes`.
So a link, Back, reload and a script all do the same thing.

- `assets/js/layer-map-state.js` decides which view is open and which way the zoom
  goes. It does not touch the page. `node --test tests/*.test.mjs` checks every
  view and every move between two views.
- `assets/js/layer-map.js` shows the view and moves it. A zoom lasts 460 ms, and Previous or Next slides for 380 ms.
- A move changes only `transform` and `opacity`. The browser does no layout and no painting in the middle of a move.
- Going back in the middle of a zoom turns it around from where it is.
- There is no motion if the person asks for less motion.
- Without JavaScript each box is a link to the same topic on `/map.html`.

## For AI agents

`/llms.txt` and `/map.html` have the full text of the map with nothing hidden.

`/profile.json` has the same facts as the pages and is built from the same files.
Every page links to it in the footer and with `<link rel="alternate">`. If a field
is renamed or removed, raise `version` in `profile.json`.

## Links

Every address from the old site still works. `/writing.html` is new and holds the
list of posts that was on the home page.
