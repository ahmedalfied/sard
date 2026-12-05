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
import { messages, interpolate, type MessageKey } from '../i18n';
import { seedFiles, seedPlaylists } from '../data/seed';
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
};

const defaultSettings: Settings = {
  locale: 'ar',
  theme: 'light',
  fontScale: 1,
  fontColor: 'default',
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
  resetAccessibility: () => void;
  fontPercent: number;
  session: Session | null;
  signIn: (session: Session) => void;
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

  const locale = settings.locale;
  const dir = locale === 'ar' ? 'rtl' : 'ltr';
  const fontPercent = FONT_PERCENTS[Math.max(0, Math.min(FONT_PERCENTS.length - 1, settings.fontScale))] ?? 100;

  const t = useCallback(
    (key: MessageKey, vars?: Record<string, string | number>) =>
      interpolate(messages[locale][key], vars),
    [locale],
  );

  useEffect(() => {
    const root = document.documentElement;
    root.lang = locale;
    root.dir = dir;
    root.dataset.theme = settings.theme;
    root.dataset.fontColor = settings.fontColor;
    root.style.setProperty('--font-scale', String(fontPercent / 100));
    document.title =
      locale === 'ar' ? 'سرد — مكتبتك المتسلسلة' : 'Sard — Your sequential library';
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

  const dismissToast = useCallback(() => {
    setToast(null);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
  }, []);

  const setLocale = useCallback(
    (next: Locale) => {
      setSettings((current) => ({ ...current, locale: next }));
      announce(
        next === 'ar'
          ? messages.ar.localeAnnounce
          : messages.en.localeAnnounce,
      );
    },
    [announce],
  );

  const setTheme = useCallback(
    (theme: Theme) => {
      setSettings((current) => ({ ...current, theme }));
      announce(
        interpolate(messages[locale].themeAnnounce, {
          theme: messages[locale][themeLabelKeys[theme]],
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
      announce(interpolate(messages[locale].fontAnnounce, { percent }));
    },
    [announce, locale],
  );

  const setFontColor = useCallback(
    (fontColor: FontColor) => {
      setSettings((current) => ({ ...current, fontColor }));
      announce(
        interpolate(messages[locale].colorAnnounce, {
          color: messages[locale][colorLabelKeys[fontColor]],
        }),
      );
    },
    [announce, locale],
  );

  const resetAccessibility = useCallback(() => {
    setSettings((current) => ({
      ...current,
      theme: defaultSettings.theme,
      fontScale: defaultSettings.fontScale,
      fontColor: defaultSettings.fontColor,
    }));
    announce(messages[locale].resetA11y);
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
    }
    if (!session && !isLandingPath(window.location.pathname)) {
      window.history.replaceState({}, '', LANDING_PATH);
      setPageState('home');
    }
  }, [session]);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      let nextFiles = seedFiles;
      let playedStoredFiles = false;
      const storedFiles = readJSON<MediaFile[] | null>(STORAGE.files, null);
      if (storedFiles) {
        playedStoredFiles = true;
        const resolved: MediaFile[] = [];
        for (const stored of storedFiles) {
          if (stored.source === 'seed') {
            const seed = seedFiles.find((candidate) => candidate.id === stored.id);
            if (seed) resolved.push({ ...seed, ...stored, url: seed.url });
          } else {
            try {
              const blob = await getLocalFile(stored.id);
              if (blob) {
                const url = URL.createObjectURL(blob);
                objectUrls.current.add(url);
                resolved.push({ ...stored, url });
              }
            } catch {
              // Skip files whose local blob is gone.
            }
          }
        }
        nextFiles = resolved;
      }

      const storedPlaylists = readJSON<Playlist[] | null>(STORAGE.playlists, null);
      let nextPlaylists = (storedPlaylists ?? seedPlaylists).map((playlist) => {
        const seed = seedPlaylists.find((candidate) => candidate.id === playlist.id);
        return seed ? { ...seed, ...playlist } : playlist;
      });
      if (playedStoredFiles) {
        const ids = new Set(nextFiles.map((file) => file.id));
        nextPlaylists = nextPlaylists.map((playlist) => ({
          ...playlist,
          itemIds: playlist.itemIds.filter((id) => ids.has(id)),
        }));
      }

      if (!active) return;
      setFiles(nextFiles);
      setPlaylists(nextPlaylists);
      setHydrated(true);
    }

    hydrate();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    writeJSON(
      STORAGE.files,
      files.map(({ url: _url, ...rest }) => rest),
    );
    writeJSON(STORAGE.playlists, playlists);
  }, [files, hydrated, playlists]);

  useEffect(() => {
    return () => {
      for (const url of objectUrls.current) URL.revokeObjectURL(url);
      objectUrls.current.clear();
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      if (announceTimer.current) window.clearTimeout(announceTimer.current);
    };
  }, []);

  const signIn = useCallback(
    (nextSession: Session) => {
      setSession(nextSession);
      setPageState('home');
      window.history.replaceState({ page: 'home' }, '', PAGE_PATHS.home);
    },
    [],
  );

  const signOut = useCallback(() => {
    setSession(null);
    setSearch('');
    setPageState('home');
    window.history.replaceState({}, '', LANDING_PATH);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
    }
    setPlayer({ queueIds: [], currentId: null, sourcePlaylistId: null });
    setVideoOpen(false);
    showToast(t('signedOut'), 'info');
  }, [showToast, t]);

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

    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onLoaded);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onLoaded);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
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

  const value: AppContextValue = {
    settings,
    locale,
    dir,
    t,
    setLocale,
    setTheme,
    setFontScale,
    setFontColor,
    resetAccessibility,
    fontPercent,
    session,
    signIn,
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
