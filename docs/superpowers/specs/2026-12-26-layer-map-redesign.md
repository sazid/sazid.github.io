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
| JavaScript | None |
| Requests to other sites | None on the home page. Project pictures on the Work page load only when opened |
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
| `_data/home.yml` | Tagline, drawing, layers, which products to show | Home, `profile.json` |
| `_data/products.yml` | Product names, links, pictures | Home, Work, `profile.json` |
| `_data/projects.yml` | All projects, newest first | Work, `profile.json` |
| `_data/resume.yml` | CV | CV, `profile.json` |
| `_data/profile.yml` | Name, role, contact | `profile.json` |

A project with "2026" in `period` is shown in full on the Work page. The others
show a summary, and the rest opens with "More".

## For AI agents

`/profile.json` has the same facts as the pages and is built from the same files.
Every page links to it in the footer and with `<link rel="alternate">`. If a field
is renamed or removed, raise `version` in `profile.json`.

## Links

Every address from the old site still works. `/writing.html` is new and holds the
list of posts that was on the home page.
