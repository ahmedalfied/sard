import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { en, interpolate, messages, translate, type MessageKey } from '../i18n';
import { dirOf, intlOf } from '../lib/locale';
import { seedFiles, seedPlaylists } from '../data/seed';
import { onAuthStateChanged } from 'firebase/auth';
import {
  classifyAuthError,
  firebaseAuth,
  signInWithGoogleAccount,
  signOutOfFirebase,
  type AuthFailure,
} from '../lib/firebase';
import {
  buildCatalogue,
  fetchCatalogue,
  fileNameFromUrl,
  isExternalUrl,
  kindFromUrl,
  mimeFromUrl,
  newLinkId,
  resolveUrl,
  serializeCatalogue,
} from '../lib/catalogue';
import { deleteLocalFile, getLocalFile, putLocalFile } from '../lib/db';
import { isLandingPath, LANDING_PATH, PAGE_PATHS, pageFromPath } from '../lib/routes';
import { FONT_PERCENTS } from './constants';
import {
  contentViews,
  coverForName,
  detectKind,
  isPlayable,
  makeId,
  sleep,
} from '../lib/format';
import type {
  FontColor,
  LinkStatus,
  Locale,
  MediaFile,
  Page,
  PlayerState,
  Playlist,
  Session,
  Settings,
  Theme,
  ToastState,
  UploadDetails,
  UploadItem,
  UploadTask,
} from '../types';

const STORAGE = {
  settings: 'sard.settings.v1',
  session: 'sard.session.v1',
  files: 'sard.files.v1',
  playlists: 'sard.playlists.v1',
  volume: 'sard.volume.v1',
  removed: 'sard.removed.v1',
};

interface Tombstones {
  files: string[];
  playlists: string[];
}

const noTombstones: Tombstones = { files: [], playlists: [] };

export interface CatalogueState {
  /** ready = catalogue.json loaded, fallback = the built-in samples are showing. */
  status: 'loading' | 'ready' | 'fallback';
  updatedAt: string;
  title: string;
}

export interface LinkDraft {
  url: string;
  title?: string;
  description?: string;
  image?: string;
  playlistId?: string;
}

const defaultSettings: Settings = {
  locale: 'ar',
  theme: 'light',
  fontScale: 1,
  fontColor: 'default',
  palette: 'ember',
};

const themeLabelKeys: Record<Theme, MessageKey> = {
  light: 'themeLight',
  dark: 'themeDark',
  contrast: 'themeContrast',
};

const colorLabelKeys: Record<FontColor, MessageKey> = {
  default: 'colorDefault',
  blue: 'colorBlue',
  forest: 'colorForest',
  plum: 'colorPlum',
};

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be blocked in private modes; the in-memory demo still works.
  }
}

interface AppContextValue {
  settings: Settings;
  locale: Locale;
  dir: 'rtl' | 'ltr';
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  setLocale: (locale: Locale) => void;
  setTheme: (theme: Theme) => void;
  setFontScale: (scale: number) => void;
  setFontColor: (color: FontColor) => void;
  setPalette: (palette: Settings['palette']) => void;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  resetAccessibility: () => void;
  fontPercent: number;
  session: Session | null;
  signIn: (session: Session) => void;
  signInWithGoogle: () => Promise<AuthFailure | null>;
  signOut: () => void;
  page: Page;
  setPage: (page: Page) => void;
  search: string;
  setSearch: (search: string) => void;
  files: MediaFile[];
  playlists: Playlist[];
  uploads: UploadTask[];
  uploadFiles: (
    incoming: FileList | File[] | UploadItem[],
    details?: UploadDetails,
  ) => Promise<void>;
  dismissUpload: (id: string) => void;
  updateFile: (
    id: string,
    updates: { title?: string; description?: string; image?: string },
  ) => void;
  deleteFile: (id: string) => void;
  createPlaylist: (name: string, description: string, image?: string) => string;
  updatePlaylist: (
    id: string,
    updates: { name?: string; description?: string; image?: string },
  ) => void;
  deletePlaylist: (id: string) => void;
  registerView: (kind: 'file' | 'playlist', id: string) => void;
  catalogue: CatalogueState;
  reloadCatalogue: () => Promise<void>;
  linkStatus: Record<string, LinkStatus>;
  checkLink: (id: string) => Promise<void>;
  markLinkDead: (id: string) => void;
  addLinkItem: (draft: LinkDraft) => MediaFile | null;
  catalogueJson: () => string;
  downloadCatalogue: () => void;
  copyCatalogue: () => Promise<boolean>;
  addFilesToPlaylist: (playlistId: string, fileIds: string[]) => void;
  removeFromPlaylist: (playlistId: string, fileId: string) => void;
  movePlaylistItem: (playlistId: string, from: number, to: number) => void;
  player: PlayerState;
  currentFile: MediaFile | null;
  currentIndex: number;
  isPlaying: boolean;
  videoOpen: boolean;
  setVideoOpen: (open: boolean) => void;
  progress: { current: number; duration: number };
  volume: number;
  muted: boolean;
  startPlayback: (fileId: string, queueIds?: string[], sourcePlaylistId?: string | null) => void;
  playPlaylist: (playlist: Playlist) => void;
  togglePlayback: () => void;
  playNext: () => void;
  playPrevious: () => void;
  seek: (seconds: number) => void;
  setVolume: (value: number) => void;
  toggleMute: () => void;
  closePlayer: () => void;
  toast: ToastState | null;
  showToast: (message: string, tone?: ToastState['tone']) => void;
  dismissToast: () => void;
  liveMessage: string;
  announce: (message: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() =>
    readJSON<Settings>(STORAGE.settings, defaultSettings),
  );
  const [session, setSession] = useState<Session | null>(() =>
    readJSON<Session | null>(STORAGE.session, null),
  );
  const [files, setFiles] = useState<MediaFile[]>(seedFiles);
  const [playlists, setPlaylists] = useState<Playlist[]>(seedPlaylists);
  const [uploads, setUploads] = useState<UploadTask[]>([]);
  const [catalogue, setCatalogue] = useState<CatalogueState>({
    status: 'loading',
    updatedAt: '',
    title: '',
  });
  const [linkStatus, setLinkStatus] = useState<Record<string, LinkStatus>>({});
  const [removed, setRemoved] = useState<Tombstones>(noTombstones);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);
  const [page, setPageState] = useState<Page>(() => pageFromPath(window.location.pathname));
  const [search, setSearch] = useState('');
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [liveMessage, setLiveMessage] = useState('');
  const [player, setPlayer] = useState<PlayerState>({
    queueIds: [],
    currentId: null,
    sourcePlaylistId: null,
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  const [progress, setProgress] = useState({ current: 0, duration: 0 });
  const [volume, setVolumeState] = useState<number>(() =>
    readJSON<number>(STORAGE.volume, 0.82),
  );
  const [muted, setMuted] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playNextRef = useRef<() => void>(() => undefined);
  const objectUrls = useRef<Set<string>>(new Set());
  const viewedItems = useRef<Set<string>>(new Set());
  const toastTimer = useRef<number | null>(null);
  const announceTimer = useRef<number | null>(null);
  const toastRef = useRef<(message: string, tone?: ToastState['tone']) => void>(() => undefined);
  const tRef = useRef<(key: MessageKey, vars?: Record<string, string | number>) => string>(
    () => '',
  );

  const locale = settings.locale;
  const dir = dirOf(locale);
  const fontPercent = FONT_PERCENTS[Math.max(0, Math.min(FONT_PERCENTS.length - 1, settings.fontScale))] ?? 100;

  const t = useCallback(
    (key: MessageKey, vars?: Record<string, string | number>) =>
      interpolate(messages[locale]?.[key] ?? en[key], vars),
    [locale],
  );

  useEffect(() => {
    const root = document.documentElement;
    root.lang = locale;
    root.dir = dir;
    root.dataset.theme = settings.theme;
    root.dataset.palette = settings.palette;
    root.dataset.fontColor = settings.fontColor;
    root.style.setProperty('--font-scale', String(fontPercent / 100));
    document.title =
      locale === 'ar' || locale === 'ur'
        ? 'سرد — مكتبتك المتسلسلة'
        : 'Sard — Your sequential library';
    writeJSON(STORAGE.settings, settings);
  }, [dir, fontPercent, locale, settings]);

  useEffect(() => {
    writeJSON(STORAGE.session, session);
  }, [session]);

  useEffect(() => {
    writeJSON(STORAGE.volume, volume);
  }, [volume]);

  const announce = useCallback((message: string) => {
    setLiveMessage('');
    if (announceTimer.current) window.clearTimeout(announceTimer.current);
    announceTimer.current = window.setTimeout(() => setLiveMessage(message), 60);
  }, []);

  const showToast = useCallback((message: string, tone: ToastState['tone'] = 'success') => {
    setToast({ id: Date.now(), message, tone });
    announce(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 4600);
  }, [announce]);

  toastRef.current = showToast;
  tRef.current = t;

  const dismissToast = useCallback(() => {
    setToast(null);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
  }, []);

  const setLocale = useCallback(
    (next: Locale) => {
      setSettings((current) => ({ ...current, locale: next }));
      announce(translate(next, 'localeAnnounce'));
    },
    [announce],
  );

  const setTheme = useCallback(
    (theme: Theme) => {
      setSettings((current) => ({ ...current, theme }));
      announce(
        interpolate(translate(locale, 'themeAnnounce'), {
          theme: translate(locale, themeLabelKeys[theme]),
        }),
      );
    },
    [announce, locale],
  );

  const setFontScale = useCallback(
    (scale: number) => {
      const next = Math.max(0, Math.min(FONT_PERCENTS.length - 1, scale));
      const percent = FONT_PERCENTS[next];
      setSettings((current) => ({ ...current, fontScale: next }));
      announce(interpolate(translate(locale, 'fontAnnounce'), { percent }));
    },
    [announce, locale],
  );

  const setFontColor = useCallback(
    (fontColor: FontColor) => {
      setSettings((current) => ({ ...current, fontColor }));
      announce(
        interpolate(translate(locale, 'colorAnnounce'), {
          color: translate(locale, colorLabelKeys[fontColor]),
        }),
      );
    },
    [announce, locale],
  );

  const setPalette = useCallback(
    (palette: Settings['palette']) => {
      setSettings((current) => ({ ...current, palette }));
    },
    [],
  );

  const resetAccessibility = useCallback(() => {
    setSettings((current) => ({
      ...current,
      theme: defaultSettings.theme,
      fontScale: defaultSettings.fontScale,
      fontColor: defaultSettings.fontColor,
    }));
    announce(translate(locale, 'resetA11y'));
  }, [announce, locale]);

  const setPage = useCallback((next: Page) => {
    setPageState(next);
    const path = PAGE_PATHS[next];
    if (window.location.pathname !== path) {
      window.history.pushState({ page: next }, '', path);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setPageState(pageFromPath(window.location.pathname));
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (session && isLandingPath(window.location.pathname)) {
      window.history.replaceState({ page: 'home' }, '', PAGE_PATHS.home);
      return;
    }
    if (!session && !isLandingPath(window.location.pathname)) {
      // A shared deep link (the published catalogue, for example) opens in the
      // local visitor workspace instead of bouncing back to the landing page,
      // so visitors can read the catalogue without an account.
      setSession({ provider: 'demo', name: t('demoAccountLabel'), email: 'demo@sard.local' });
      setPageState(pageFromPath(window.location.pathname));
    }
  }, [session, t]);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      // The published catalogue is the base library for everyone; the bundled
      // samples are only a fallback for a first run or a missing file.
      const published = await fetchCatalogue();
      const baseFiles = published && published.files.length > 0 ? published.files : seedFiles;
      const basePlaylists =
        published && published.playlists.length > 0 ? published.playlists : seedPlaylists;

      const tombstones = readJSON<Tombstones>(STORAGE.removed, noTombstones);
      const deletedFiles = new Set(tombstones.files ?? []);
      const deletedPlaylists = new Set(tombstones.playlists ?? []);

      const storedFiles = readJSON<MediaFile[] | null>(STORAGE.files, null) ?? [];
      const storedById = new Map(storedFiles.map((stored) => [stored.id, stored]));

      const localFiles: MediaFile[] = [];
      for (const stored of storedFiles) {
        if (stored.source !== 'local') continue;
        try {
          const blob = await getLocalFile(stored.id);
          if (!blob) continue;
          const url = URL.createObjectURL(blob);
          objectUrls.current.add(url);
          localFiles.push({ ...stored, url });
        } catch {
          // Skip files whose local blob is gone.
        }
      }

      const publishedFiles = baseFiles
        .filter((file) => !deletedFiles.has(file.id))
        .map((base) => {
          const stored = storedById.get(base.id);
          if (!stored || stored.source === 'local') return base;
          return {
            ...base,
            title: stored.title ?? base.title,
            description: stored.description ?? base.description,
            image: stored.image ?? base.image,
            views: stored.views ?? base.views,
          };
        });

      const draftedFiles = storedFiles.filter(
        (stored) =>
          stored.source === 'link' &&
          !deletedFiles.has(stored.id) &&
          !baseFiles.some((base) => base.id === stored.id),
      );

      const nextFiles = [...localFiles, ...draftedFiles, ...publishedFiles];

      const storedPlaylists = readJSON<Playlist[] | null>(STORAGE.playlists, null);
      let nextPlaylists: Playlist[];
      if (storedPlaylists) {
        const storedPlaylistIds = new Set(storedPlaylists.map((playlist) => playlist.id));
        const edited = storedPlaylists.map((playlist) => {
          const base = basePlaylists.find((candidate) => candidate.id === playlist.id);
          if (!base) return playlist;
          return {
            ...base,
            name: playlist.name || base.name,
            description: playlist.description ?? base.description,
            image: playlist.image ?? base.image,
            itemIds: playlist.itemIds,
            views: playlist.views ?? base.views,
          };
        });
        // Libraries added to the catalogue since this device last saved still show up.
        const added = basePlaylists.filter(
          (base) => !storedPlaylistIds.has(base.id) && !deletedPlaylists.has(base.id),
        );
        nextPlaylists = [...edited, ...added];
      } else {
        nextPlaylists = basePlaylists.filter((playlist) => !deletedPlaylists.has(playlist.id));
      }

      const fileIds = new Set(nextFiles.map((file) => file.id));
      nextPlaylists = nextPlaylists.map((playlist) => ({
        ...playlist,
        itemIds: playlist.itemIds.filter((id) => fileIds.has(id)),
      }));

      if (!active) return;
      setRemoved({ files: [...deletedFiles], playlists: [...deletedPlaylists] });
      setCatalogue({
        status: published ? 'ready' : 'fallback',
        updatedAt: published?.updatedAt ?? '',
        title: published?.title ?? '',
      });
      setFiles(nextFiles);
      setPlaylists(nextPlaylists);
      setHydrated(true);
    }

    hydrate();
    return () => {
      active = false;
    };
  }, [reloadToken]);

  useEffect(() => {
    if (!hydrated) return;
    // Object URLs die with the page, so local blobs are restored from IndexedDB
    // instead; every other file keeps its real link.
    writeJSON(
      STORAGE.files,
      files.map((file) =>
        file.source === 'local' ? { ...file, url: '' } : file,
      ),
    );
    writeJSON(STORAGE.playlists, playlists);
    writeJSON(STORAGE.removed, removed);
  }, [files, hydrated, playlists, removed]);

  useEffect(() => {
    return () => {
      for (const url of objectUrls.current) URL.revokeObjectURL(url);
      objectUrls.current.clear();
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      if (announceTimer.current) window.clearTimeout(announceTimer.current);
    };
  }, []);

  // Real accounts come from Firebase; a Firebase user is the source of truth.
  useEffect(() => {
    let unsubscribe: () => void = () => undefined;
    try {
      unsubscribe = onAuthStateChanged(firebaseAuth(), (user) => {
        setSession((current) => {
          if (user) {
            return {
              provider: 'google',
              name: user.displayName || user.email?.split('@')[0] || 'Sard',
              email: user.email ?? '',
              photoURL: user.photoURL ?? undefined,
              uid: user.uid,
            };
          }
          return current?.provider === 'google' ? null : current;
        });
      });
    } catch {
      // Without Firebase the demo path still works.
    }
    return () => unsubscribe();
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<AuthFailure | null> => {
    try {
      const user = await signInWithGoogleAccount();
      setSession({
        provider: 'google',
        name: user.displayName || user.email?.split('@')[0] || 'Sard',
        email: user.email ?? '',
        photoURL: user.photoURL ?? undefined,
        uid: user.uid,
      });
      setPageState('home');
      window.history.replaceState({ page: 'home' }, '', PAGE_PATHS.home);
      showToast(t('googleWelcome'), 'success');
      return null;
    } catch (error) {
      return classifyAuthError(error);
    }
  }, [showToast, t]);

  const signIn = useCallback(
    (nextSession: Session) => {
      setSession(nextSession);
      setPageState('home');
      window.history.replaceState({ page: 'home' }, '', PAGE_PATHS.home);
    },
    [],
  );

  const signOut = useCallback(() => {
    if (session?.provider === 'google') void signOutOfFirebase();
    setSession(null);
    setSearch('');
    setPageState('home');
    window.history.replaceState({}, '', LANDING_PATH);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
      delete audioRef.current.dataset.fileId;
    }
    setPlayer({ queueIds: [], currentId: null, sourcePlaylistId: null });
    setVideoOpen(false);
    showToast(t('signedOut'), 'info');
  }, [session?.provider, showToast, t]);

  const updateUploadTask = useCallback((id: string, patch: Partial<UploadTask>) => {
    setUploads((current) =>
      current.map((upload) => (upload.id === id ? { ...upload, ...patch } : upload)),
    );
  }, []);

  const uploadFiles = useCallback(
    async (incoming: FileList | File[] | UploadItem[], details?: UploadDetails) => {
      const list = (Array.isArray(incoming) ? incoming : Array.from(incoming)) as Array<
        File | UploadItem
      >;
      if (list.length === 0) return;

      const items = list.map((entry) => {
        const isFile = entry instanceof File;
        const file = isFile ? entry : entry.file;
        const extra = isFile ? (list.length === 1 ? details : undefined) : entry;
        const id = makeId('file');
        const task: UploadTask = {
          id,
          name: file.name,
          progress: 2,
          status: 'uploading',
          kind: detectKind(file),
        };
        return { file, id, task, extra };
      });

      setUploads((current) => [...current, ...items.map((item) => item.task)]);

      let completed = 0;
      await Promise.all(
        items.map(async ({ file, id, task, extra }) => {
          try {
            for (const step of [14, 31, 48, 66, 83, 94]) {
              await sleep(95);
              updateUploadTask(id, { progress: step });
            }
            try {
              await putLocalFile(id, file);
            } catch {
              // The in-memory object URL still lets the user preview the file.
            }
            const url = URL.createObjectURL(file);
            objectUrls.current.add(url);
            const media: MediaFile = {
              id,
              name: file.name,
              title: extra?.title?.trim() || file.name,
              description: extra?.description?.trim() || '',
              image: extra?.image || undefined,
              views: 0,
              size: file.size,
              mime: file.type || 'application/octet-stream',
              kind: task.kind,
              uploadedAt: new Date().toISOString(),
              url,
              source: 'local',
              cover: coverForName(file.name),
            };
            setFiles((current) => [media, ...current]);
            updateUploadTask(id, { progress: 100, status: 'done' });
            completed += 1;
            announce(`${t('uploadAnnounce')} ${media.title ?? file.name}`);
            window.setTimeout(() => {
              setUploads((current) => current.filter((upload) => upload.id !== id));
            }, 6500);
          } catch {
            updateUploadTask(id, { status: 'error' });
            showToast(t('uploadError'), 'warning');
          }
        }),
      );

      if (completed > 0) {
        showToast(
          completed === 1
            ? t('uploadSuccess')
            : t('uploadSuccessMultiple'),
          'success',
        );
      }
    },
    [announce, showToast, t, updateUploadTask],
  );

  const dismissUpload = useCallback((id: string) => {
    setUploads((current) => current.filter((upload) => upload.id !== id));
  }, []);

  const registerView = useCallback((kind: 'file' | 'playlist', id: string) => {
    const marker = `${kind}:${id}`;
    if (viewedItems.current.has(marker)) return;
    viewedItems.current.add(marker);
    try {
      const storageKey = `sard.viewed.v1.${marker}`;
      if (window.sessionStorage.getItem(storageKey)) return;
      window.sessionStorage.setItem(storageKey, '1');
    } catch {
      // Session storage may be blocked; the in-memory guard still prevents duplicates.
    }
    if (kind === 'file') {
      setFiles((current) =>
        current.map((file) =>
          file.id === id ? { ...file, views: contentViews(file) + 1 } : file,
        ),
      );
    } else {
      setPlaylists((current) =>
        current.map((playlist) =>
          playlist.id === id
            ? { ...playlist, views: contentViews(playlist) + 1 }
            : playlist,
        ),
      );
    }
  }, []);

  const updateFile = useCallback(
    (id: string, updates: { title?: string; description?: string; image?: string }) => {
      setFiles((current) =>
        current.map((file) =>
          file.id === id
            ? {
                ...file,
                title: updates.title?.trim() || file.name,
                description:
                  updates.description === undefined
                    ? file.description
                    : updates.description.trim(),
                image: updates.image === undefined ? file.image : updates.image || undefined,
              }
            : file,
        ),
      );
      showToast(t('fileUpdated'), 'success');
    },
    [showToast, t],
  );

  const closePlayer = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
      delete audioRef.current.dataset.fileId;
      audioRef.current.load();
    }
    setPlayer({ queueIds: [], currentId: null, sourcePlaylistId: null });
    setVideoOpen(false);
    setIsPlaying(false);
    setProgress({ current: 0, duration: 0 });
  }, []);

  const deleteFile = useCallback(
    (id: string) => {
      const target = files.find((file) => file.id === id);
      if (!target) return;
      if (target.source === 'local') {
        if (target.url) {
          URL.revokeObjectURL(target.url);
          objectUrls.current.delete(target.url);
        }
        deleteLocalFile(target.id).catch(() => undefined);
      }
      setFiles((current) => current.filter((file) => file.id !== id));
      setRemoved((current) =>
        current.files.includes(id) ? current : { ...current, files: [...current.files, id] },
      );
      setPlaylists((current) =>
        current.map((playlist) =>
          playlist.itemIds.includes(id)
            ? {
                ...playlist,
                itemIds: playlist.itemIds.filter((itemId) => itemId !== id),
                updatedAt: new Date().toISOString(),
              }
            : playlist,
        ),
      );
      if (player.currentId === id) closePlayer();
      else {
        setPlayer((current) => ({
          ...current,
          queueIds: current.queueIds.filter((queueId) => queueId !== id),
        }));
      }
      showToast(t('fileDeleted'), 'info');
    },
    [closePlayer, files, player.currentId, showToast, t],
  );

  const createPlaylist = useCallback(
    (name: string, description: string, image?: string) => {
      const now = new Date().toISOString();
      const playlist: Playlist = {
        id: makeId('playlist'),
        name: name.trim(),
        description: description.trim(),
        image: image || undefined,
        views: 0,
        itemIds: [],
        createdAt: now,
        updatedAt: now,
      };
      setPlaylists((current) => [playlist, ...current]);
      showToast(t('playlistCreated'), 'success');
      return playlist.id;
    },
    [showToast, t],
  );

  const updatePlaylist = useCallback(
    (id: string, updates: { name?: string; description?: string; image?: string }) => {
      setPlaylists((current) =>
        current.map((playlist) =>
          playlist.id === id
            ? {
                ...playlist,
                name: updates.name?.trim() || playlist.name,
                description: updates.description?.trim() ?? playlist.description,
                image:
                  updates.image === undefined ? playlist.image : updates.image || undefined,
                updatedAt: new Date().toISOString(),
              }
            : playlist,
        ),
      );
      showToast(t('playlistUpdated'), 'success');
    },
    [showToast, t],
  );

  const deletePlaylist = useCallback(
    (id: string) => {
      setPlaylists((current) => current.filter((playlist) => playlist.id !== id));
      setRemoved((current) =>
        current.playlists.includes(id)
          ? current
          : { ...current, playlists: [...current.playlists, id] },
      );
      if (player.sourcePlaylistId === id) {
        setPlayer((current) => ({ ...current, sourcePlaylistId: null }));
      }
      showToast(t('playlistDeleted'), 'info');
    },
    [player.sourcePlaylistId, showToast, t],
  );

  const addFilesToPlaylist = useCallback(
    (playlistId: string, fileIds: string[]) => {
      let added = 0;
      let duplicates = 0;
      setPlaylists((current) =>
        current.map((playlist) => {
          if (playlist.id !== playlistId) return playlist;
          const fresh = fileIds.filter((id) => !playlist.itemIds.includes(id));
          duplicates += fileIds.length - fresh.length;
          added = fresh.length;
          if (fresh.length === 0) return playlist;
          return {
            ...playlist,
            itemIds: [...playlist.itemIds, ...fresh],
            updatedAt: new Date().toISOString(),
          };
        }),
      );
      if (added > 0) {
        showToast(t('itemAdded'), 'success');
      } else if (duplicates > 0) {
        showToast(t('alreadyInPlaylist'), 'info');
      }
    },
    [showToast, t],
  );

  const removeFromPlaylist = useCallback(
    (playlistId: string, fileId: string) => {
      setPlaylists((current) =>
        current.map((playlist) =>
          playlist.id === playlistId
            ? {
                ...playlist,
                itemIds: playlist.itemIds.filter((id) => id !== fileId),
                updatedAt: new Date().toISOString(),
              }
            : playlist,
        ),
      );
      announce(t('itemRemoved'));
    },
    [announce, t],
  );

  const movePlaylistItem = useCallback(
    (playlistId: string, from: number, to: number) => {
      setPlaylists((current) =>
        current.map((playlist) => {
          if (playlist.id !== playlistId) return playlist;
          if (
            from < 0 ||
            to < 0 ||
            from >= playlist.itemIds.length ||
            to >= playlist.itemIds.length ||
            from === to
          ) {
            return playlist;
          }
          const next = [...playlist.itemIds];
          const [moved] = next.splice(from, 1);
          next.splice(to, 0, moved);
          return { ...playlist, itemIds: next, updatedAt: new Date().toISOString() };
        }),
      );
      announce(t('itemMoved'));
    },
    [announce, t],
  );

  const startPlayback = useCallback(
    (fileId: string, queueIds?: string[], sourcePlaylistId: string | null = null) => {
      const file = files.find((candidate) => candidate.id === fileId);
      if (!file || !isPlayable(file.kind)) {
        showToast(t('noPlayback'), 'warning');
        return;
      }
      const requested = queueIds && queueIds.length > 0
        ? queueIds
        : files.filter((candidate) => isPlayable(candidate.kind)).map((candidate) => candidate.id);
      const queue = requested.filter((id) => {
        const candidate = files.find((entry) => entry.id === id);
        return Boolean(candidate && isPlayable(candidate.kind));
      });
      if (!queue.includes(fileId)) queue.unshift(fileId);
      setPlayer({ queueIds: queue, currentId: fileId, sourcePlaylistId });
      if (file.kind === 'video') {
        audioRef.current?.pause();
        setVideoOpen(true);
      } else {
        setVideoOpen(false);
      }
    },
    [files, showToast, t],
  );

  const playPlaylist = useCallback(
    (playlist: Playlist) => {
      const queue = playlist.itemIds.filter((id) => {
        const file = files.find((candidate) => candidate.id === id);
        return Boolean(file && isPlayable(file.kind));
      });
      if (queue.length === 0) {
        showToast(t('noPlayableFiles'), 'warning');
        return;
      }
      registerView('playlist', playlist.id);
      startPlayback(queue[0], playlist.itemIds, playlist.id);
    },
    [files, registerView, showToast, startPlayback, t],
  );

  const playOffset = useCallback(
    (offset: number) => {
      setPlayer((current) => {
        const queue = current.queueIds.filter((id) => {
          const file = files.find((candidate) => candidate.id === id);
          return Boolean(file && isPlayable(file.kind));
        });
        if (queue.length === 0) return current;
        const at = queue.indexOf(current.currentId ?? '');
        const nextIndex = at < 0 ? 0 : (at + offset + queue.length) % queue.length;
        return { ...current, queueIds: queue, currentId: queue[nextIndex] };
      });
    },
    [files],
  );

  const playNext = useCallback(() => playOffset(1), [playOffset]);
  const playPrevious = useCallback(() => playOffset(-1), [playOffset]);

  playNextRef.current = playNext;

  const currentFile = useMemo(
    () => files.find((file) => file.id === player.currentId) ?? null,
    [files, player.currentId],
  );
  const currentIndex = currentFile ? player.queueIds.indexOf(currentFile.id) : -1;

  useEffect(() => {
    if (currentFile) registerView('file', currentFile.id);
  }, [currentFile?.id, registerView]);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.volume = volume;
    audioRef.current = audio;

    const onTime = () => {
      setProgress({
        current: audio.currentTime || 0,
        duration: Number.isFinite(audio.duration) ? audio.duration : 0,
      });
    };
    const onLoaded = () => {
      setProgress({
        current: audio.currentTime || 0,
        duration: Number.isFinite(audio.duration) ? audio.duration : 0,
      });
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => playNextRef.current();
    const onError = () => {
      const failedId = audio.dataset.fileId;
      if (!failedId || !audio.error) return;
      setLinkStatus((current) =>
        current[failedId] === 'dead' ? current : { ...current, [failedId]: 'dead' },
      );
      toastRef.current(tRef.current('linkDeadToast'), 'warning');
    };

    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onLoaded);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onLoaded);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
    };
    // Volume is applied by the effect below; the audio element is created once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
      audioRef.current.muted = muted;
    }
  }, [muted, volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!currentFile || currentFile.kind !== 'audio') {
      audio.pause();
      setIsPlaying(false);
      setProgress({ current: 0, duration: 0 });
      return;
    }
    if (audio.dataset.fileId !== currentFile.id) {
      audio.dataset.fileId = currentFile.id;
      audio.src = currentFile.url;
      audio.load();
      const promise = audio.play();
      if (promise) {
        promise.catch(() => setIsPlaying(false));
      }
    }
  }, [currentFile]);

  useEffect(() => {
    if (!currentFile) return;
    setVideoOpen(currentFile.kind === 'video');
    announce(
      `${t('playingAnnounce')} ${currentFile.name}`,
    );
    // Only re-announce when the track changes, not on every locale change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentFile?.id]);

  const togglePlayback = useCallback(() => {
    if (!currentFile) {
      const firstPlayable = files.find((file) => isPlayable(file.kind));
      if (firstPlayable) startPlayback(firstPlayable.id);
      return;
    }
    if (currentFile.kind === 'video') {
      setVideoOpen(true);
      return;
    }
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      const promise = audio.play();
      if (promise) promise.catch(() => setIsPlaying(false));
    } else {
      audio.pause();
      announce(t('pausedAnnounce'));
    }
  }, [announce, currentFile, files, startPlayback, t]);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const duration = Number.isFinite(audio.duration) ? audio.duration : progress.duration;
    const next = Math.max(0, Math.min(duration || 0, seconds));
    audio.currentTime = next;
    setProgress((current) => ({ ...current, current: next }));
  }, [progress.duration]);

  const setVolume = useCallback((value: number) => {
    const next = Math.max(0, Math.min(1, value));
    setVolumeState(next);
    if (next > 0) setMuted(false);
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((current) => !current);
  }, []);

  useEffect(() => {
    if (!videoOpen && currentFile?.kind === 'video') {
      // A closed video modal pauses its media because the element unmounts.
      setIsPlaying(false);
    }
  }, [currentFile?.kind, videoOpen]);

  const reloadCatalogue = useCallback(async () => {
    setHydrated(false);
    setReloadToken((token) => token + 1);
  }, []);

  const markLinkDead = useCallback((id: string) => {
    setLinkStatus((current) =>
      current[id] === 'dead' ? current : { ...current, [id]: 'dead' },
    );
  }, []);

  const probeLink = useCallback(async (file: MediaFile): Promise<LinkStatus> => {
    if (!isExternalUrl(file.url)) return 'ok';
    if (file.kind === 'audio' || file.kind === 'video') {
      return new Promise<LinkStatus>((resolve) => {
        const element = document.createElement(file.kind === 'audio' ? 'audio' : 'video');
        let settled = false;
        let timer: number | undefined;
        const settle = (status: LinkStatus) => {
          if (settled) return;
          settled = true;
          if (timer) window.clearTimeout(timer);
          element.removeAttribute('src');
          element.load();
          resolve(status);
        };
        element.addEventListener('loadedmetadata', () => settle('ok'));
        element.addEventListener('error', () => settle('dead'));
        timer = window.setTimeout(() => settle('unknown'), 15000);
        element.preload = 'metadata';
        element.src = file.url;
      });
    }
    try {
      const response = await fetch(file.url, { method: 'GET', headers: { Range: 'bytes=0-0' } });
      return response.ok || response.status === 206 ? 'ok' : 'dead';
    } catch {
      return 'unknown';
    }
  }, []);

  const checkLink = useCallback(
    async (id: string) => {
      const file = files.find((candidate) => candidate.id === id);
      if (!file) return;
      setLinkStatus((current) => ({ ...current, [id]: 'checking' }));
      const status = await probeLink(file);
      setLinkStatus((current) => ({ ...current, [id]: status }));
    },
    [files, probeLink],
  );

  const addLinkItem = useCallback(
    (draft: LinkDraft) => {
      const raw = draft.url.trim();
      if (!raw) return null;
      const name = fileNameFromUrl(raw) || 'file';
      const title = draft.title?.trim() || name.replace(/\.[^.]+$/, '');
      const file: MediaFile = {
        id: newLinkId(),
        name,
        title,
        description: draft.description?.trim() ?? '',
        image: draft.image || undefined,
        size: 0,
        mime: mimeFromUrl(raw),
        kind: kindFromUrl(raw),
        uploadedAt: new Date().toISOString(),
        url: resolveUrl(raw),
        source: 'link',
        cover: coverForName(title),
        views: 0,
      };
      setFiles((current) => [file, ...current]);
      if (draft.playlistId) {
        setPlaylists((current) =>
          current.map((playlist) =>
            playlist.id === draft.playlistId
              ? {
                  ...playlist,
                  itemIds: [...playlist.itemIds, file.id],
                  updatedAt: new Date().toISOString(),
                }
              : playlist,
          ),
        );
      }
      showToast(t('linkAdded'), 'success');
      return file;
    },
    [showToast, t],
  );

  const catalogueJson = useCallback(
    () => serializeCatalogue(buildCatalogue(files, playlists, catalogue.title || undefined)),
    [catalogue.title, files, playlists],
  );

  const downloadCatalogue = useCallback(() => {
    const blob = new Blob([catalogueJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'catalogue.json';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast(t('catalogueDownloaded'), 'success');
  }, [catalogueJson, showToast, t]);

  const copyCatalogue = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(catalogueJson());
      showToast(t('catalogueCopied'), 'success');
      return true;
    } catch {
      showToast(t('copyFailed'), 'warning');
      return false;
    }
  }, [catalogueJson, showToast, t]);

  const value: AppContextValue = {
    settings,
    locale,
    dir,
    t,
    setLocale,
    setTheme,
    setFontScale,
    setFontColor,
    setPalette,
    settingsOpen,
    setSettingsOpen,
    resetAccessibility,
    fontPercent,
    session,
    signIn,
    signInWithGoogle,
    signOut,
    page,
    setPage,
    search,
    setSearch,
    files,
    playlists,
    uploads,
    uploadFiles,
    dismissUpload,
    updateFile,
    deleteFile,
    createPlaylist,
    updatePlaylist,
    deletePlaylist,
    registerView,
    catalogue,
    reloadCatalogue,
    linkStatus,
    checkLink,
    markLinkDead,
    addLinkItem,
    catalogueJson,
    downloadCatalogue,
    copyCatalogue,
    addFilesToPlaylist,
    removeFromPlaylist,
    movePlaylistItem,
    player,
    currentFile,
    currentIndex,
    isPlaying,
    videoOpen,
    setVideoOpen,
    progress,
    volume,
    muted,
    startPlayback,
    playPlaylist,
    togglePlayback,
    playNext,
    playPrevious,
    seek,
    setVolume,
    toggleMute,
    closePlayer,
    toast,
    showToast,
    dismissToast,
    liveMessage,
    announce,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}
