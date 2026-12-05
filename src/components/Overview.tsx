import {
  ArrowRight,
  CalendarClock,
  HardDrive,
  ListMusic,
  Music2,
  Play,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  contentTitle,
  formatBytes,
  formatDuration,
  formatNumber,
  greetingKey,
  durationOfPlaylist,
} from '../lib/format';
import type { MediaFile, Playlist } from '../types';
import UploadPanel from './UploadPanel';
import FileCard from './FileCard';
import FileFormDialog from './FileFormDialog';
import { AddToPlaylistDialog, ConfirmDialog, FileDetailsDialog } from './dialogs';
import { PlaylistMosaic } from './visuals';
import { useState } from 'react';

export default function Overview({
  onOpenPlaylist,
  onCreatePlaylist,
}: {
  onOpenPlaylist: (id: string) => void;
  onCreatePlaylist: () => void;
}) {
  const {
    t,
    locale,
    session,
    files,
    playlists,
    setPage,
    playPlaylist,
    deleteFile,
  } = useApp();
  const [addFile, setAddFile] = useState<MediaFile | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaFile | null>(null);
  const [detailFile, setDetailFile] = useState<MediaFile | null>(null);
  const [editFile, setEditFile] = useState<MediaFile | null>(null);

  const recent = [...files]
    .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())
    .slice(0, 6);
  const recentIds = recent.map((file) => file.id);
  const playableCount = files.filter((file) => file.kind === 'audio' || file.kind === 'video').length;
  const totalSize = files.reduce((total, file) => total + file.size, 0);
  const storagePercent = Math.min(100, (totalSize / (2 * 1024 * 1024 * 1024)) * 100);
  const displayName = session?.provider === 'demo' ? t('demoAccountLabel') : session?.name ?? '';

  const stats = [
    {
      key: 'files',
      icon: Sparkles,
      label: t('statFiles'),
      value: formatNumber(files.length, locale),
      hint: t('statFilesHint'),
      tone: 'ember',
    },
    {
      key: 'storage',
      icon: HardDrive,
      label: t('statStorage'),
      value: formatBytes(totalSize, locale, t),
      hint: t('statStorageHint'),
      tone: 'ocean',
    },
    {
      key: 'playlists',
      icon: ListMusic,
      label: t('statPlaylists'),
      value: formatNumber(playlists.length, locale),
      hint: t('statPlaylistsHint'),
      tone: 'forest',
    },
    {
      key: 'playable',
      icon: Music2,
      label: t('statPlayable'),
      value: formatNumber(playableCount, locale),
      hint: t('statPlayableHint'),
      tone: 'plum',
    },
  ];

  const openPlaylist = (playlist: Playlist) => {
    onOpenPlaylist(playlist.id);
    setPage('playlists');
  };

  return (
    <div className="overview page-stack">
      <header className="page-heading overview-heading">
        <div>
          <span className="eyebrow">{t(greetingKey())}</span>
          <h1>{displayName}</h1>
          <p>{t('homeSubtitle')}</p>
        </div>
        <div className="heading-actions">
          <button type="button" className="button button-ghost" onClick={() => setPage('files')}>
            {t('browseLibrary')}
            <ArrowRight size={16} className="icon-flip-rtl" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="button button-primary"
            onClick={() => {
              document.getElementById('upload-title')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              window.setTimeout(() => document.getElementById('upload-input')?.click(), 450);
            }}
          >
            <Plus size={17} aria-hidden="true" />
            {t('uploadFirst')}
          </button>
        </div>
      </header>

      <UploadPanel />

      <section className="stats-grid" aria-label={t('navHome')}>
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <article key={stat.key} className={`stat-card stat-${stat.tone}`}>
              <span className="stat-icon" aria-hidden="true">
                <Icon size={19} />
              </span>
              <span className="stat-value">{stat.value}</span>
              <span className="stat-label">{stat.label}</span>
              <span className="stat-hint">{stat.hint}</span>
              {stat.key === 'storage' && (
                <span className="stat-storage-bar" aria-hidden="true">
                  <i style={{ width: `${Math.max(4, storagePercent)}%` }} />
                </span>
              )}
            </article>
          );
        })}
      </section>

      <div className="overview-layout">
        <section className="recent-section" aria-labelledby="recent-title">
          <div className="section-title-row">
            <div>
              <h2 id="recent-title">{t('recentFiles')}</h2>
              <p>{t('recentSubtitle')}</p>
            </div>
            <button type="button" className="text-button" onClick={() => setPage('files')}>
              {t('viewAll')}
              <ArrowRight size={15} className="icon-flip-rtl" aria-hidden="true" />
            </button>
          </div>
          {recent.length === 0 ? (
            <div className="empty-card">
              <CalendarClock size={26} aria-hidden="true" />
              <h3>{t('noFilesTitle')}</h3>
              <p>{t('noFilesText')}</p>
            </div>
          ) : (
            <div className="file-grid recent-grid">
              {recent.map((file) => (
                <FileCard
                  key={file.id}
                  file={file}
                  queueIds={recentIds}
                  view="grid"
                  onAdd={setAddFile}
                  onDelete={setDeleteTarget}
                  onDetails={setDetailFile}
                  onEdit={setEditFile}
                />
              ))}
            </div>
          )}
        </section>

        <aside className="playlist-rail" aria-labelledby="rail-title">
          <div className="section-title-row">
            <div>
              <h2 id="rail-title">{t('playlistsTitle')}</h2>
              <p>{t('playlistsSubtitle')}</p>
            </div>
          </div>

          <div className="rail-list">
            {playlists.slice(0, 3).map((playlist) => {
              const playlistFiles = playlist.itemIds
                .map((id) => files.find((file) => file.id === id))
                .filter((file): file is MediaFile => Boolean(file));
              const total = durationOfPlaylist(files, playlist.itemIds);
              const summary = `${formatNumber(playlist.itemIds.length, locale)} ${
                playlist.itemIds.length === 1 ? t('item') : t('items')
              }${total > 0 ? ` · ${formatDuration(total, locale, t)}` : ''}`;
              return (
                <article key={playlist.id} className="rail-playlist">
                  <button
                    type="button"
                    className="rail-playlist-main"
                    onClick={() => openPlaylist(playlist)}
                  >
                    <span className="sr-only">{t('open')}</span>
                    <PlaylistMosaic files={playlistFiles} image={playlist.image} />
                    <span className="rail-playlist-copy">
                      <strong>{playlist.name}</strong>
                      <small>{summary}</small>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="rail-play-button"
                    onClick={() => playPlaylist(playlist)}
                    aria-label={`${t('playAll')} — ${playlist.name}`}
                    title={t('playAll')}
                  >
                    <Play size={15} fill="currentColor" aria-hidden="true" />
                  </button>
                </article>
              );
            })}
          </div>

          <button type="button" className="rail-create" onClick={onCreatePlaylist}>
            <Plus size={17} aria-hidden="true" />
            {t('createPlaylist')}
          </button>
        </aside>
      </div>

      {addFile && <AddToPlaylistDialog file={addFile} onClose={() => setAddFile(null)} />}
      {deleteTarget && (
        <ConfirmDialog
          title={t('deleteFileTitle')}
          text={t('deleteFileText', { name: contentTitle(deleteTarget) })}
          confirmLabel={t('delete')}
          onConfirm={() => deleteFile(deleteTarget.id)}
          onClose={() => setDeleteTarget(null)}
        />
      )}
      {detailFile && (
        <FileDetailsDialog
          file={detailFile}
          onClose={() => setDetailFile(null)}
          onAdd={(file) => {
            setDetailFile(null);
            setAddFile(file);
          }}
          onEdit={(file) => {
            setDetailFile(null);
            setEditFile(file);
          }}
        />
      )}
      {editFile && <FileFormDialog file={editFile} onClose={() => setEditFile(null)} />}
    </div>
  );
}
