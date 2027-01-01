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
- **Published catalogue** — `public/catalogue.json` is the shared library every visitor loads, so the site shows real content instead of an empty browser. Files can live on any free host (Top4Top, Internet Archive, any direct mp3/mp4/pdf link); the catalogue only stores their links.
- **Local-first working copy** — your own uploads, edits and drafts stay in `localStorage` and IndexedDB until you publish them by downloading the catalogue and committing it.

## Publishing content

Everything a visitor sees comes from **`public/catalogue.json`**. It is plain JSON in the repository, it is fetched when the site loads, and it needs no server or account.

```json
{
  "version": 1,
  "updatedAt": "2027-01-01T00:00:00.000Z",
  "title": "مكتبة سرد",
  "items": [
    {
      "id": "episode-01",
      "title": "الحلقة الأولى",
      "description": "شرح قصير يظهر تحت العنوان",
      "file": "https://example.com/episode-01.mp3",
      "kind": "audio",
      "duration": 1830,
      "size": 44040192,
      "cover": "ember",
      "addedAt": "2027-01-01T00:00:00.000Z"
    }
  ],
  "libraries": [
    {
      "id": "series-01",
      "name": "السلسلة الأولى",
      "description": "تسلسل من الحلقات",
      "items": ["episode-01"],
      "createdAt": "2027-01-01T00:00:00.000Z"
    }
  ]
}
```

Rules that matter:

- `file` is either a **full URL** (Top4Top, Internet Archive, any direct file link) or a **path inside `public/`** such as `media/episode-01.mp3`.
- `id` must be unique. Everything else is optional: `kind` (audio/video/installer/archive/other) and `mime` are guessed from the file extension when missing, `size` may be `0`, and `addedAt` defaults to the publish time.
- `libraries` is what the Playlists page calls a library; `items` is the ordered list of item ids.
- Free hosts delete files. Top4Top keeps a file for **365 days**, so the app shows an estimated expiry date for any `top4top` link, and a dead link is reported on the card, in the item details and on the publish page.

### Publish from inside the app

1. Sign in and open **النشر / Publish** in the sidebar.
2. Upload the file to your host (Top4Top, Internet Archive…) and copy its **direct** link.
3. Paste the link, give it a title and a library, and press **أضف للكتالوج**.
4. Press **تنزيل catalogue.json** and commit the downloaded file to `public/catalogue.json`.

The page also lists every published item with a **Check link** button, and it prints the exact JSON before you download it. Anything you uploaded from your own device stays local: only items with a real link can be published.

## Accounts, languages and the live strip

- **Real accounts**: Google sign-in through Firebase Authentication on the owner's `maktaba-2026` project, **Spark plan only** — no billing, no Firestore, no Storage. The browser identifiers live in `src/lib/firebase.ts` and are public by design. The site's host must be listed under **Authentication → Settings → Authorized domains** in the Firebase console, or Google sign-in answers `auth/unauthorized-domain` (the app shows that in plain words instead of failing silently). Visitors can still browse the published catalogue without an account; the visitor workspace stays in the browser and creates nothing.
- **Twelve interface languages** (`src/lib/locale.ts`, `src/i18n-locales.ts`): Arabic and English are complete; the other ten cover the interface a visitor reads and fall back to English for the rest. Each language carries its own direction, so Arabic and Urdu switch the layout to RTL.
- **Five colour palettes × light/dark** (`html[data-palette]` in `src/styles/base.css`) plus the contrast theme, and reading sizes, all saved per device. Settings live in the dialog opened from the language button or the accessibility dock.
- **Live strip** under the welcome message: clock, localised date, city, temperature and prayer times. Weather comes from Open-Meteo, prayer times from Al-Adhan, both free and key-less. The city follows the browser location when allowed and otherwise stays Cairo; the picker changes it.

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
