import type { CoverTone, MediaFile, MediaKind, Playlist } from '../types';
import { coverForName, extensionOf, makeId } from './format';
import { BASE_PATH } from './routes';

/**
 * The published catalogue
 * =======================
 *
 * `public/catalogue.json` is the one file that decides what every visitor sees.
 * It is plain JSON, it lives in the repository, and the site fetches it on load,
 * so publishing content means editing that file and pushing it — nothing else.
 *
 * Shape (every field except `id` + a file link is optional):
 *
 * {
 *   "version": 1,
 *   "updatedAt": "2027-01-01T00:00:00.000Z",
 *   "title": "مكتبة سرد",
 *   "items": [
 *     {
 *       "id": "episode-01",
 *       "title": "الحلقة الأولى",
 *       "description": "…",
 *       "file": "https://a.top4top.io/…/episode-01.mp3",
 *       "kind": "audio",
 *       "duration": 1830,
 *       "size": 44040192,
 *       "cover": "ember",
 *       "image": "https://…/cover.jpg",
 *       "addedAt": "2027-01-01T00:00:00.000Z",
 *       "views": 0
 *     }
 *   ],
 *   "libraries": [
 *     {
 *       "id": "series-01",
 *       "name": "السلسلة الأولى",
 *       "description": "…",
 *       "items": ["episode-01"],
 *       "createdAt": "2027-01-01T00:00:00.000Z"
 *     }
 *   ]
 * }
 *
 * `file` may be a full URL (Top4Top, Internet Archive, any direct mp3/mp4/pdf)
 * or a path inside `public/` such as "media/episode-01.mp3".
 */

export interface CatalogueItem {
  id?: string;
  title?: string;
  name?: string;
  description?: string;
  /** Direct link to the file, or a path inside the site. */
  file?: string;
  url?: string;
  kind?: MediaKind;
  mime?: string;
  size?: number;
  duration?: number;
  cover?: CoverTone;
  image?: string;
  addedAt?: string;
  uploadedAt?: string;
  views?: number;
  /** Marks the shipped examples so they are labelled as samples, not as his content. */
  demo?: boolean;
}

export interface CatalogueLibrary {
  id?: string;
  name?: string;
  description?: string;
  items?: string[];
  itemIds?: string[];
  image?: string;
  views?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CatalogueDocument {
  version?: number;
  updatedAt?: string;
  title?: string;
  items?: CatalogueItem[];
  libraries?: CatalogueLibrary[];
  /** Accepted aliases so an older or hand-written file still loads. */
  files?: CatalogueItem[];
  playlists?: CatalogueLibrary[];
}

export interface CataloguePayload {
  title: string;
  updatedAt: string;
  files: MediaFile[];
  playlists: Playlist[];
}

export const CATALOGUE_FILE = 'catalogue.json';
export const CATALOGUE_URL = `${BASE_PATH}/${CATALOGUE_FILE}`;

const mimeByExtension: Record<string, string> = {
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  flac: 'audio/flac',
  opus: 'audio/opus',
  weba: 'audio/webm',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mkv: 'video/x-matroska',
  mov: 'video/quicktime',
  m4v: 'video/mp4',
  ogv: 'video/ogg',
  pdf: 'application/pdf',
  epub: 'application/epub+zip',
  zip: 'application/zip',
  rar: 'application/vnd.rar',
  '7z': 'application/x-7z-compressed',
  exe: 'application/x-msdownload',
  msi: 'application/x-msi',
  apk: 'application/vnd.android.package-archive',
  txt: 'text/plain',
};

const kindByExtension: Record<string, MediaKind> = {
  mp3: 'audio',
  wav: 'audio',
  ogg: 'audio',
  oga: 'audio',
  m4a: 'audio',
  aac: 'audio',
  flac: 'audio',
  opus: 'audio',
  weba: 'audio',
  mp4: 'video',
  webm: 'video',
  mkv: 'video',
  mov: 'video',
  m4v: 'video',
  ogv: 'video',
  pdf: 'other',
  epub: 'other',
  txt: 'other',
  zip: 'archive',
  rar: 'archive',
  '7z': 'archive',
  tar: 'archive',
  gz: 'archive',
  exe: 'installer',
  msi: 'installer',
  apk: 'installer',
  dmg: 'installer',
  pkg: 'installer',
};

const tones: CoverTone[] = ['ember', 'ocean', 'forest', 'sand', 'plum', 'ink'];

export function isExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url) || url.startsWith('data:');
}

export function hostOf(url: string): string {
  if (!isExternalUrl(url)) return '';
  try {
    return new URL(url, window.location.href).host.replace(/^www\./, '');
  } catch {
    return '';
  }
}

/** Turn a catalogue path into a URL the browser can open on any deployment. */
export function resolveUrl(path: string): string {
  const value = path.trim();
  if (!value) return '';
  if (isExternalUrl(value)) return value;
  if (value.startsWith('/')) return value;
  return `${BASE_PATH}/${value.replace(/^\.?\//, '')}`;
}

export function fileNameFromUrl(url: string): string {
  try {
    const parsed = new URL(url, window.location.href);
    const last = parsed.pathname.split('/').filter(Boolean).pop() ?? '';
    return decodeURIComponent(last);
  } catch {
    return url.split('/').filter(Boolean).pop() ?? url;
  }
}

export function kindFromUrl(url: string): MediaKind {
  const extension = extensionOf(fileNameFromUrl(url));
  return kindByExtension[extension] ?? 'other';
}

export function mimeFromUrl(url: string): string {
  const extension = extensionOf(fileNameFromUrl(url));
  return mimeByExtension[extension] ?? 'application/octet-stream';
}

/**
 * Top4Top keeps a file for 365 days. Anything hosted there gets an estimated
 * expiry date so a dead link can be spotted before a visitor hits it.
 */
export function estimatedExpiry(file: MediaFile): Date | null {
  const host = hostOf(file.url);
  if (!host.includes('top4top')) return null;
  const added = new Date(file.uploadedAt).getTime();
  const base = Number.isFinite(added) ? added : Date.now();
  return new Date(base + 365 * 24 * 60 * 60 * 1000);
}

function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

export function itemToFile(item: CatalogueItem, index: number): MediaFile | null {
  const link = (item.file ?? item.url ?? '').trim();
  if (!link) return null;
  const url = resolveUrl(link);
  const fallbackName = fileNameFromUrl(link) || `file-${index + 1}`;
  const title = (item.title ?? item.name ?? '').trim() || fallbackName.replace(/\.[^.]+$/, '');
  const kind = item.kind ?? kindFromUrl(link);
  const addedAt = item.addedAt ?? item.uploadedAt ?? '';
  return {
    id: (item.id ?? '').trim() || `pub-${slug(title) || index}`,
    name: (item.name ?? '').trim() || fallbackName,
    title,
    description: item.description?.trim() ?? '',
    size: Number.isFinite(item.size) ? Number(item.size) : 0,
    mime: item.mime ?? mimeFromUrl(link),
    kind,
    uploadedAt: addedAt || new Date().toISOString(),
    url,
    source: item.demo ? 'seed' : 'published',
    cover: item.cover ?? coverForName(title),
    duration: Number.isFinite(item.duration) ? Number(item.duration) : undefined,
    image: item.image ? resolveUrl(item.image) : undefined,
    views: Number.isFinite(item.views) ? Number(item.views) : 0,
  };
}

export function libraryToPlaylist(
  library: CatalogueLibrary,
  index: number,
  knownIds: Set<string>,
): Playlist {
  const itemIds = (library.items ?? library.itemIds ?? []).filter((id) => knownIds.has(id));
  const now = new Date().toISOString();
  return {
    id: (library.id ?? '').trim() || `library-${index + 1}`,
    name: (library.name ?? '').trim() || `Library ${index + 1}`,
    description: library.description?.trim() ?? '',
    itemIds,
    createdAt: library.createdAt ?? now,
    updatedAt: library.updatedAt ?? library.createdAt ?? now,
    image: library.image ? resolveUrl(library.image) : undefined,
    views: Number.isFinite(library.views) ? Number(library.views) : 0,
  };
}

export function parseCatalogue(document: CatalogueDocument): CataloguePayload {
  const rawItems = document.items ?? document.files ?? [];
  const files: MediaFile[] = [];
  const seen = new Set<string>();
  rawItems.forEach((item, index) => {
    const file = itemToFile(item, index);
    if (!file || seen.has(file.id)) return;
    seen.add(file.id);
    files.push(file);
  });
  const ids = new Set(files.map((file) => file.id));
  const playlists = (document.libraries ?? document.playlists ?? []).map((library, index) =>
    libraryToPlaylist(library, index, ids),
  );
  return {
    title: document.title?.trim() || 'Sard',
    updatedAt: document.updatedAt ?? '',
    files,
    playlists,
  };
}

export async function fetchCatalogue(): Promise<CataloguePayload | null> {
  try {
    const response = await fetch(CATALOGUE_URL, { cache: 'no-cache' });
    if (!response.ok) return null;
    const document = (await response.json()) as CatalogueDocument;
    if (!document || typeof document !== 'object') return null;
    return parseCatalogue(document);
  } catch {
    return null;
  }
}

/** Build the JSON that goes back into public/catalogue.json. */
export function buildCatalogue(
  files: MediaFile[],
  playlists: Playlist[],
  previousTitle?: string,
): CatalogueDocument {
  const publishable = files.filter((file) => file.source !== 'local');
  const ids = new Set(publishable.map((file) => file.id));
  const items: CatalogueItem[] = publishable.map((file) => {
    const item: CatalogueItem = {
      id: file.id,
      title: file.title?.trim() || file.name,
      description: file.description?.trim() || undefined,
      file: file.url,
      kind: file.kind,
      mime: file.mime,
    };
    if (file.size > 0) item.size = file.size;
    if (file.duration) item.duration = file.duration;
    if (file.image) item.image = file.image;
    item.cover = file.cover;
    item.addedAt = file.uploadedAt;
    if (file.views) item.views = file.views;
    if (file.source === 'seed') item.demo = true;
    return item;
  });

  const libraries: CatalogueLibrary[] = playlists.map((playlist) => ({
    id: playlist.id,
    name: playlist.name,
    description: playlist.description || undefined,
    items: playlist.itemIds.filter((id) => ids.has(id)),
    image: playlist.image,
    createdAt: playlist.createdAt,
    updatedAt: playlist.updatedAt,
    views: playlist.views || undefined,
  }));

  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    title: previousTitle,
    items,
    libraries,
  };
}

export function serializeCatalogue(document: CatalogueDocument): string {
  return `${JSON.stringify(document, null, 2)}\n`;
}

export function newLinkId(): string {
  return makeId('item');
}
