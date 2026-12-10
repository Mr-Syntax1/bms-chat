# BMS Chat documentation artwork

This directory contains the original SVG artwork used by the root README files. It is documentation source material only; the application does not load these files.

## Visual system

The artwork is derived from the app's existing visual identity:

- void and panel colors from the dark surface scale;
- indigo `#6366f1`, violet `#8b5cf6`, magenta `#d946ef`, cyan `#06b6d4`;
- cozy game accents: orange `#ff9a4d`, gold `#ffc66d`, forest `#5d9b78`, voice green `#65f5a0`;
- Vazirmatn for Persian copy and a neutral system sans stack for English copy.

`design-tokens.css` is a source-of-truth reference for designers. GitHub does not load it into README rendering.

## Assets

| File | Purpose |
|---|---|
| `bms-hero-en.svg` | English hero banner |
| `bms-hero-fa.svg` | Persian RTL hero banner |
| `bms-logo-mark.svg` | Documentation mark built from overlapping speech bubbles |
| `bms-architecture.svg` | Verified system topology |
| `bms-campfire-en.svg` | English 3D campsite feature illustration |
| `bms-campfire-fa.svg` | Persian 3D campsite feature illustration |
| `preview-placeholder-en.svg` | Screenshot showcase using real captures from `gamerealphotos/` |
| `preview-placeholder-fa.svg` | Persian screenshot showcase using the same three captures |
| `bms-divider.svg` | Section separator |
| `icon-realtime.svg` | Realtime rooms and DMs |
| `icon-presence.svg` | Presence, typing and read state |
| `icon-calls.svg` | Calls and screen sharing |
| `icon-files.svg` | Direct file sharing |
| `icon-push.svg` | In-app and Web Push notifications |
| `icon-game.svg` | Cozy Forest Campfire |
| `icon-pwa.svg` | Installable PWA |
| `icon-auth.svg` | JWT authentication |

## GitHub constraints

- The READMEs use standalone `<img>` elements and GitHub-compatible HTML.
- No `<style>`, JavaScript, external CSS framework or animation dependency is used.
- Mermaid diagrams are plain fenced `mermaid` blocks.
- The screenshot showcase embeds optimized JPEG copies of the three genuine captures in `gamerealphotos/`, so GitHub renders them without external lookups. Re-embed both localized SVGs if those source captures change.
