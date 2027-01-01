export type Locale =
  | 'ar'
  | 'en'
  | 'fr'
  | 'es'
  | 'pt'
  | 'de'
  | 'ru'
  | 'tr'
  | 'ur'
  | 'hi'
  | 'zh'
  | 'id';

/** Five colour palettes, each working in light and dark. */
export type Palette = 'ember' | 'ocean' | 'forest' | 'sand' | 'plum';
export type Direction = 'rtl' | 'ltr';
export type Theme = 'light' | 'dark' | 'contrast';
export type FontColor = 'default' | 'blue' | 'forest' | 'plum';
export type MediaKind = 'audio' | 'video' | 'installer' | 'archive' | 'other';
export type CoverTone = 'ember' | 'ocean' | 'forest' | 'sand' | 'plum' | 'ink';
export type Page = 'home' | 'files' | 'playlists' | 'catalogue';

/**
 * Where a file came from:
 * - seed      an example shipped with the site (catalogue entry marked demo)
 * - published it is in public/catalogue.json, so every visitor sees it
 * - link      added here from a direct link, waiting to be published
 * - local     uploaded from this device only (IndexedDB, never leaves it)
 */
export type MediaSource = 'seed' | 'published' | 'link' | 'local';

/** Result of probing whether an external file link still answers. */
export type LinkStatus = 'unknown' | 'checking' | 'ok' | 'dead';

export interface MediaFile {
  id: string;
  name: string;
  size: number;
  mime: string;
  kind: MediaKind;
  uploadedAt: string;
  url: string;
  source: MediaSource;
  cover: CoverTone;
  duration?: number;
  /** Friendly title shown to visitors. Falls back to the original file name. */
  title?: string;
  /** Public explanation shown on cards and in the details view. */
  description?: string;
  /** Optional cover image stored as a data URL. */
  image?: string;
  /** Local demo visitor count. */
  views?: number;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  itemIds: string[];
  createdAt: string;
  updatedAt: string;
  /** Optional cover image stored as a data URL. */
  image?: string;
  /** Local demo visitor count. */
  views?: number;
}

export interface UploadDetails {
  title?: string;
  description?: string;
  image?: string;
}

export interface UploadItem extends UploadDetails {
  file: File;
}

export interface Settings {
  locale: Locale;
  theme: Theme;
  fontScale: number;
  fontColor: FontColor;
  palette: Palette;
}

export interface Session {
  /** google = a real Firebase account; demo = the local visitor workspace. */
  provider: 'demo' | 'local' | 'google';
  name: string;
  email: string;
  photoURL?: string;
  uid?: string;
}

export interface UploadTask {
  id: string;
  name: string;
  progress: number;
  status: 'uploading' | 'done' | 'error';
  kind: MediaKind;
}

export interface PlayerState {
  queueIds: string[];
  currentId: string | null;
  sourcePlaylistId: string | null;
}

export interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'info' | 'warning';
}
