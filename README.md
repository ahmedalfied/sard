# Sard / سَرْد

[![Deploy Sard to GitHub Pages](https://github.com/ahmedalfied/sard/actions/workflows/deploy.yml/badge.svg)](https://github.com/ahmedalfied/sard/actions/workflows/deploy.yml)

**Live site:** <https://ahmedalfied.github.io/sard/>

**Repository:** <https://github.com/ahmedalfied/sard>

Sard is a bilingual file library and sequential playlist workspace. Upload audio, video, installers, and archives, then organize them into ordered libraries that can play from start to finish.

The name comes from the Arabic word for narration or sequence — “Your files, in one sequence.”

## Features

- **Bilingual by design** — full Arabic and English UI with instant switching, RTL/LTR direction changes, and localized dates, numbers, durations, and messages.
- **Welcoming entry point** — a two-line welcome message stays at the top of the landing page and the signed-in workspace.
- **Readable URLs** — page links use names instead of numbers: `/overview`, `/files`, and `/playlists`, with browser back/forward and direct navigation support.
- **File workspace** — upload with progress feedback, preview file details, download, search, filter by type, and sort by date, title, size, or kind.
- **Visitor-ready details** — give each file or library a friendly title, a custom cover image (up to 1 MB), and a public description; cards and details show a localized visitor count.
- **Sequential playlists** — create, rename, describe, reorder, and delete libraries; add or remove files; play a queue with automatic next-track behavior.
- **Accessible media playback** — persistent audio player with seek and volume controls, an accessible video dialog, keyboard focus handling, and descriptive labels.
- **Reading comfort controls** — fixed accessibility dock with six font sizes, light/dark/high-contrast themes, four text colors, and a one-click reset.
- **Screen-reader support** — semantic landmarks, skiplink, labeled controls, live announcements, visible focus styles, and reduced-motion support.
- **Local-first demo** — metadata and settings persist in `localStorage`; uploaded blobs persist in IndexedDB. No account, server, or file ever leaves the browser.

## Tech stack

- React 19 + TypeScript
- Vite
- Lucide icons
- Modular hand-written CSS

No UI framework or backend is required for the demo.

## Getting started

Use a current LTS version of Node.js.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, normally <http://localhost:5173>. The landing page lives at `/`; after signing in, navigation uses named routes such as `/files` and `/playlists`. When deploying the production build to a static host, configure it to rewrite unknown paths to `index.html` so direct links keep working.

## Deploy to GitHub Pages

Sard is deployed from the public repository **<https://github.com/ahmedalfied/sard>** and is live at **<https://ahmedalfied.github.io/sard/>**.

Every push to `main` triggers the `Deploy Sard to GitHub Pages` workflow, which installs dependencies, builds the site, and publishes `dist/` with GitHub Actions. To publish an update:

```bash
git add .
git commit -m "Describe the update"
git push
```

GitHub Pages is enabled with **GitHub Actions** as the source, and the workflow sets the Vite base path from the repository name automatically. `dist/404.html` keeps deep links such as `/sard/files` working on GitHub Pages. Local production builds default to the `/sard/` base as well.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite development server with hot reload. |
| `npm run build` | Type-check and create a production build in `dist/`. |
| `npm run preview` | Serve the production build locally. |

On Windows PowerShell, use `npm.cmd` if script execution policy blocks `npm`.

## Demo access

- Click **Explore the demo** to enter as a guest.
- Or use the sign-in/sign-up form with any valid email and a password of at least eight characters.
- Google, Microsoft, Yahoo, and Apple buttons simulate provider sign-in.
- Authentication is intentionally local-only; credentials are not validated by a server.

## Project structure

```text
src/
  components/       UI: landing, shell, files, playlists, player, dialogs, accessibility
  context/          AppContext: state, persistence, auth, uploads, playback, announcements
  data/             Seeded demo files and playlists
  lib/              Formatting helpers, routes, and IndexedDB blob storage
  styles/           Modular stylesheets imported by styles.css
  i18n.ts           Arabic and English message dictionaries
  types.ts          Shared application types
public/
  media/            Generated demo audio, video, installer, and archive assets
  robots.txt
scripts/
  generate-media.mjs
  postbuild.mjs     Creates the GitHub Pages 404 fallback
.github/
  workflows/
    deploy.yml      Builds and publishes the site to GitHub Pages
LIVE_DEMO.md        Live and local run links
```

## Persistence

| Data | Storage |
| --- | --- |
| Settings, session, file metadata, playlists, volume | `localStorage` under `sard.*.v1` keys |
| Uploaded file blobs | IndexedDB database `sard-local-files`, object store `blobs` |
| Seed media | `public/media`, served as static files |

Uploaded files are kept locally. Reloading the page restores both metadata and blobs. Deleting a local file also removes its IndexedDB entry.

Custom cover images are stored as data URLs alongside the other metadata. Because they count toward the browser's `localStorage` quota, images are capped at 1 MB each. Visitor counts are local demo numbers: opening a file's details, playing it, or selecting a library adds one visit once per browser session per item.

To reset the demo, sign out and clear the site’s local storage and IndexedDB, or run the following in the browser console:

```js
localStorage.clear();
indexedDB.deleteDatabase('sard-local-files');
location.reload();
```

## Accessibility notes

- Uses landmarks, headings, lists, buttons, form labels, and a skiplink.
- Announces language, theme, upload, and queue changes through a polite live region.
- Dialog focus is managed, Tab is contained, Escape closes, and focus returns to the opener.
- Reordering supports drag and drop plus `Alt+ArrowUp` / `Alt+ArrowDown` on queue rows.
- The accessibility dock remains reachable above the persistent player on smaller screens.
- Styles include high-contrast and reduced-motion variants.

## Future backend integration

The UI talks to `AppContext` rather than directly to storage, which keeps the migration path straightforward:

1. Replace the simulated auth callbacks in `src/context/AppContext.tsx` with a real auth provider.
2. Replace `uploadFiles` and the IndexedDB helpers in `src/lib/db.ts` with signed upload requests and a cloud storage API.
3. Load files and playlists from an API instead of `seed.ts` and local persistence.
4. Keep the `MediaFile`, `Playlist`, `Settings`, and `Session` contracts in `src/types.ts`, or map API responses into them.
5. Move playback URLs to signed, expiring URLs while leaving the player/queue logic unchanged.

## License

Demo project. Add a license before distributing or reusing the brand assets.
