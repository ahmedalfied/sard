export type Locale = 'ar' | 'en';
export type Direction = 'rtl' | 'ltr';
export type Theme = 'light' | 'dark' | 'contrast';
export type FontColor = 'default' | 'blue' | 'forest' | 'plum';
export type MediaKind = 'audio' | 'video' | 'installer' | 'archive' | 'other';
export type CoverTone = 'ember' | 'ocean' | 'forest' | 'sand' | 'plum' | 'ink';
export type Page = 'home' | 'files' | 'playlists';

export interface MediaFile {
  id: string;
  name: string;
  size: number;
  mime: string;
  kind: MediaKind;
  uploadedAt: string;
  url: string;
  source: 'seed' | 'local';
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
}

export interface Session {
  provider: 'demo' | 'local' | 'google' | 'microsoft' | 'yahoo' | 'apple';
  name: string;
  email: string;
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
