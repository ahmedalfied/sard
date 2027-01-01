import type { Locale, MediaFile, MediaKind, CoverTone } from '../types';
import type { MessageKey } from '../i18n';

export function formatBytes(bytes: number, locale: Locale, t: (key: MessageKey) => string): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return `0 ${t('kilobytes')}`;
  const units: Array<{ limit: number; divisor: number; key: MessageKey }> = [
    { limit: 1024 * 1024 * 1024, divisor: 1024 * 1024 * 1024, key: 'gigabytes' },
    { limit: 1024 * 1024, divisor: 1024 * 1024, key: 'megabytes' },
    { limit: 1024, divisor: 1024, key: 'kilobytes' },
  ];
  const unit = units.find((candidate) => bytes >= candidate.limit) ?? units[2];
  const value = bytes / unit.divisor;
  const formatted = new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-US', {
    maximumFractionDigits: value >= 10 ? 1 : 2,
  }).format(value);
  return `${formatted} ${t(unit.key)}`;
}

export function formatDateTime(iso: string, locale: Locale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function formatDate(iso: string, locale: Locale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-GB', {
    dateStyle: 'medium',
  }).format(date);
}

export function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const remaining = total % 60;
  return `${minutes}:${String(remaining).padStart(2, '0')}`;
}

export function formatDuration(seconds: number, locale: Locale, t: (key: MessageKey, vars?: Record<string, string | number>) => string): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—';
  const total = Math.round(seconds);
  // The unit templates already carry {count}, so the number is passed once and
  // formatted once: "1m 30s" / "١ د ٣٠ ث".
  const unit = (key: 'hoursShort' | 'minutesShort' | 'secondsShort', value: number) =>
    t(key, { count: formatNumber(value, locale) });
  if (total >= 3600) {
    const hours = Math.floor(total / 3600);
    const minutes = Math.round((total % 3600) / 60);
    return `${unit('hoursShort', hours)} ${unit('minutesShort', minutes)}`;
  }
  if (total >= 60) {
    const minutes = Math.floor(total / 60);
    const remaining = total % 60;
    return `${unit('minutesShort', minutes)} ${unit('secondsShort', remaining)}`;
  }
  return unit('secondsShort', total);
}

export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-US').format(value);
}

export function kindLabelKey(kind: MediaKind): MessageKey {
  const map: Record<MediaKind, MessageKey> = {
    audio: 'audio',
    video: 'video',
    installer: 'installer',
    archive: 'archive',
    other: 'other',
  };
  return map[kind];
}

const audioExtensions = ['mp3', 'wav', 'ogg', 'oga', 'm4a', 'aac', 'flac', 'opus', 'weba'];
const videoExtensions = ['mp4', 'webm', 'mkv', 'mov', 'm4v', 'avi', 'ogv'];
const installerExtensions = ['exe', 'msi', 'apk', 'dmg', 'pkg', 'deb', 'rpm', 'appx'];
const archiveExtensions = ['zip', 'rar', '7z', 'tar', 'gz', 'tgz', 'bz2', 'xz'];

export function extensionOf(name: string): string {
  const clean = name.split(/[?#]/)[0];
  const index = clean.lastIndexOf('.');
  return index >= 0 ? clean.slice(index + 1).toLowerCase() : '';
}

export function detectKind(file: File): MediaKind {
  const ext = extensionOf(file.name);
  if (file.type.startsWith('audio/') || audioExtensions.includes(ext)) return 'audio';
  if (file.type.startsWith('video/') || videoExtensions.includes(ext)) return 'video';
  if (installerExtensions.includes(ext)) return 'installer';
  if (archiveExtensions.includes(ext) || file.type.includes('zip') || file.type.includes('compressed')) {
    return 'archive';
  }
  return 'other';
}

const tones: CoverTone[] = ['ember', 'ocean', 'forest', 'sand', 'plum', 'ink'];

export function coverForName(name: string): CoverTone {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return tones[hash % tones.length];
}

export function makeId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function greetingKey(): 'greetingMorning' | 'greetingAfternoon' | 'greetingEvening' {
  const hour = new Date().getHours();
  if (hour < 12) return 'greetingMorning';
  if (hour < 18) return 'greetingAfternoon';
  return 'greetingEvening';
}

/** Chip label for where a file comes from. */
export function sourceLabelKey(source: MediaFile['source']): MessageKey {
  const map: Record<MediaFile['source'], MessageKey> = {
    seed: 'sample',
    published: 'sourcePublished',
    link: 'sourceDraft',
    local: 'local',
  };
  return map[source];
}

export function isPlayable(kind: MediaKind): boolean {
  return kind === 'audio' || kind === 'video';
}

export function contentTitle(item: { name: string; title?: string }): string {
  return item.title?.trim() || item.name;
}

export function contentDescription(item: { description?: string }): string {
  return item.description?.trim() ?? '';
}

export function contentViews(item: { views?: number }): number {
  return Math.max(0, item.views ?? 0);
}

export function durationOfPlaylist(files: Array<{ id: string; duration?: number }>, itemIds: string[]): number {
  return itemIds.reduce((total, id) => {
    const file = files.find((candidate) => candidate.id === id);
    return total + (file?.duration ?? 0);
  }, 0);
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}
