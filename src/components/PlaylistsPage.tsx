import { useEffect, useMemo, useState, type DragEvent, type KeyboardEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Clock3,
  Eye,
  GripVertical,
  ListMusic,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  contentTitle,
  contentViews,
  durationOfPlaylist,
  formatBytes,
  formatClock,
  formatDate,
  formatDuration,
  formatNumber,
  kindLabelKey,
} from '../lib/format';
import type { MediaFile, Playlist } from '../types';
import { KindIcon, MediaCover, PlaylistMosaic } from './visuals';
import {
  AddFilesDialog,
  AddToPlaylistDialog,
  ConfirmDialog,
  FileDetailsDialog,
  PlaylistFormDialog,
} from './dialogs';

interface PlaylistsPageProps {
  selectedId: string;
  onSelect: (id: string) => void;
  createRequested?: boolean;
  onCreateRequestHandled?: () => void;
}

export default function PlaylistsPage({
  selectedId,
  onSelect,
  createRequested = false,
  onCreateRequestHandled,
}: PlaylistsPageProps) {
  const {
    t,
    locale,
    files,
    playlists,
    search,
    setSearch,
    playPlaylist,
    startPlayback,
    removeFromPlaylist,
    movePlaylistItem,
    deletePlaylist,
    registerView,
    currentFile,
    isPlaying,
  } = useApp();
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Playlist | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Playlist | null>(null);
  const [addFilesTarget, setAddFilesTarget] = useState<Playlist | null>(null);
  const [detailFile, setDetailFile] = useState<MediaFile | null>(null);
  const [addToPlaylistFile, setAddToPlaylistFile] = useState<MediaFile | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!createRequested) return;
    setCreateOpen(true);
    onCreateRequestHandled?.();
  }, [createRequested, onCreateRequestHandled]);

  const active = playlists.find((playlist) => playlist.id === selectedId) ?? playlists[0] ?? null;
  const activeId = active?.id;

  useEffect(() => {
    if (activeId) registerView('playlist', activeId);
  }, [activeId, registerView]);

  const query = search.trim().toLocaleLowerCase(locale);
  const filteredPlaylists = useMemo(
    () =>
      playlists.filter(
        (playlist) =>
          !query ||
          playlist.name.toLocaleLowerCase(locale).includes(query) ||
          playlist.description.toLocaleLowerCase(locale).includes(query) ||
          playlist.itemIds.some((id) => {
            const file = files.find((candidate) => candidate.id === id);
            return file
              ? `${contentTitle(file)} ${file.name}`
                  .toLocaleLowerCase(locale)
                  .includes(query)
              : false;
          }),
      ),
    [files, locale, playlists, query],
  );

  const activeFiles = active
    ? active.itemIds
        .map((id) => files.find((file) => file.id === id))
        .filter((file): file is MediaFile => Boolean(file))
    : [];
  const activeDuration = active ? durationOfPlaylist(files, active.itemIds) : 0;

  const move = (playlist: Playlist, from: number, to: number) => {
    if (to < 0 || to >= playlist.itemIds.length) return;
    movePlaylistItem(playlist.id, from, to);
  };

  const handleRowKey = (
    event: KeyboardEvent<HTMLDivElement>,
    playlist: Playlist,
    index: number,
  ) => {
    if (!event.altKey) return;
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      move(playlist, index, index - 1);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      move(playlist, index, index + 1);
    }
  };

  return (
    <div className="playlists-page page-stack">
      <header className="page-heading">
        <div>
          <span className="eyebrow">
            <ListMusic size={14} aria-hidden="true" />
            {t('sequence')}
          </span>
          <h1>{t('playlistsTitle')}</h1>
          <p>{t('playlistsSubtitle')}</p>
        </div>
        <div className="heading-actions">
          <span className="heading-count">
            {playlists.length === 1
              ? t('playlistCountOne')
              : t('playlistCount', { count: formatNumber(playlists.length, locale) })}
          </span>
          <button type="button" className="button button-primary" onClick={() => setCreateOpen(true)}>
            <Plus size={17} aria-hidden="true" />
            {t('createPlaylist')}
          </button>
        </div>
      </header>

      {playlists.length === 0 ? (
        <div className="empty-state empty-playlists">
          <span className="empty-state-icon" aria-hidden="true">
            <ListMusic size={28} />
          </span>
          <h2>{t('emptyPlaylistsTitle')}</h2>
          <p>{t('emptyPlaylistsText')}</p>
          <button type="button" className="button button-primary" onClick={() => setCreateOpen(true)}>
            <Plus size={16} aria-hidden="true" />
            {t('createPlaylist')}
          </button>
        </div>
      ) : (
        <div className="playlists-layout">
          <aside className="playlist-sidebar" aria-label={t('playlistsTitle')}>
            <div className="playlist-search">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t('search')}
                aria-label={t('search')}
              />
              {search && (
                <button type="button" onClick={() => setSearch('')} aria-label={t('clearFilters')}>
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>
            <div className="playlist-list" role="list">
              {filteredPlaylists.length === 0 ? (
                <p className="playlist-no-results">{t('noSearchResults')}</p>
              ) : (
                filteredPlaylists.map((playlist) => {
                  const playlistFiles = playlist.itemIds
                    .map((id) => files.find((file) => file.id === id))
                    .filter((file): file is MediaFile => Boolean(file));
                  const playlistDuration = durationOfPlaylist(files, playlist.itemIds);
                  const isActive = active?.id === playlist.id;
                  const summary = `${formatNumber(playlist.itemIds.length, locale)} ${
                    playlist.itemIds.length === 1 ? t('item') : t('items')
                  }${playlistDuration > 0 ? ` · ${formatDuration(playlistDuration, locale, t)}` : ''} · ${formatNumber(contentViews(playlist), locale)} ${t('visitors')}`;
                  return (
                    <article
                      key={playlist.id}
                      className={`playlist-list-item${isActive ? ' is-active' : ''}`}
                      role="listitem"
                    >
                      <button
                        type="button"
                        className="playlist-list-main"
                        onClick={() => onSelect(playlist.id)}
                        aria-current={isActive ? 'true' : undefined}
                      >
                        <span className="sr-only">{t('open')}</span>
                        <PlaylistMosaic
                          files={playlistFiles}
                          image={playlist.image}
                          className="sidebar-mosaic"
                        />
                        <span className="playlist-list-copy">
                          <strong>{playlist.name}</strong>
                          <small>{summary}</small>
                        </span>
                      </button>
                      <button
                        type="button"
                        className="playlist-quick-play"
                        onClick={() => playPlaylist(playlist)}
                        aria-label={`${t('playAll')} — ${playlist.name}`}
                        title={t('playAll')}
                      >
                        <Play size={14} fill="currentColor" aria-hidden="true" />
                      </button>
                    </article>
                  );
                })
              )}
            </div>
          </aside>

          {active ? (
            <section className="playlist-detail" aria-labelledby="playlist-title">
              <div className="playlist-hero">
                <PlaylistMosaic
                  files={activeFiles}
                  image={active.image}
                  className="playlist-hero-mosaic"
                />
                <div className="playlist-hero-copy">
                  <span className="eyebrow">{t('sequence')}</span>
                  <h2 id="playlist-title">{active.name}</h2>
                  <p>{active.description || t('queueHint')}</p>
                  <div className="playlist-meta">
                    <span>
                      <ListMusic size={14} aria-hidden="true" />
                      {formatNumber(active.itemIds.length, locale)}{' '}
                      {active.itemIds.length === 1 ? t('item') : t('items')}
                    </span>
                    {activeDuration > 0 && (
                      <span>
                        <Clock3 size={14} aria-hidden="true" />
                        {formatDuration(activeDuration, locale, t)}
                      </span>
                    )}
                    <span>
                      <CalendarDays size={14} aria-hidden="true" />
                      {t('createdOn')} {formatDate(active.createdAt, locale)}
                    </span>
                    <span>
                      <Eye size={14} aria-hidden="true" />
                      {t('visitorsCount', {
                        count: formatNumber(contentViews(active), locale),
                      })}
                    </span>
                  </div>
                </div>
                <div className="playlist-hero-actions">
                  <button
                    type="button"
                    className="button button-primary"
                    onClick={() => playPlaylist(active)}
                  >
                    <Play size={16} fill="currentColor" aria-hidden="true" />
                    {t('playAll')}
                  </button>
                  <button
                    type="button"
                    className="button button-secondary"
                    onClick={() => setAddFilesTarget(active)}
                  >
                    <Plus size={16} aria-hidden="true" />
                    {t('addFiles')}
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    onClick={() => setEditTarget(active)}
                    aria-label={t('editPlaylist')}
                    title={t('editPlaylist')}
                  >
                    <Pencil size={17} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="icon-button icon-button-danger"
                    onClick={() => setDeleteTarget(active)}
                    aria-label={t('deletePlaylist')}
                    title={t('deletePlaylist')}
                  >
                    <Trash2 size={17} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="queue-heading">
                <div>
                  <h3>{t('queue')}</h3>
                  <p>{t('queueHint')}</p>
                </div>
                <span className="queue-count">
                  {formatNumber(active.itemIds.length, locale)}{' '}
                  {active.itemIds.length === 1 ? t('item') : t('items')}
                </span>
              </div>

              {activeFiles.length === 0 ? (
                <div className="empty-card queue-empty">
                  <ListMusic size={26} aria-hidden="true" />
                  <h3>{t('playlistEmptyTitle')}</h3>
                  <p>{t('playlistEmptyText')}</p>
                  <button
                    type="button"
                    className="button button-primary button-small"
                    onClick={() => setAddFilesTarget(active)}
                  >
                    <Plus size={15} aria-hidden="true" />
                    {t('addFiles')}
                  </button>
                </div>
              ) : (
                <>
                  <p className="queue-hint" id="queue-hint">
                    <GripVertical size={14} aria-hidden="true" />
                    {t('dragHint')}
                  </p>
                  <div className="queue-list" role="list" aria-describedby="queue-hint">
                    {activeFiles.map((file, index) => {
                      const isCurrent = currentFile?.id === file.id;
                      return (
                        <div
                          key={file.id}
                          role="listitem"
                          tabIndex={0}
                          className={`queue-row${isCurrent ? ' is-current' : ''}${
                            dragOverIndex === index ? ' is-drag-over' : ''
                          }${dragIndex === index ? ' is-dragging' : ''}`}
                          draggable
                          onDragStart={(event: DragEvent<HTMLDivElement>) => {
                            setDragIndex(index);
                            event.dataTransfer.effectAllowed = 'move';
                            event.dataTransfer.setData('text/plain', String(index));
                          }}
                          onDragEnd={() => {
                            setDragIndex(null);
                            setDragOverIndex(null);
                          }}
                          onDragOver={(event) => {
                            event.preventDefault();
                            event.dataTransfer.dropEffect = 'move';
                            setDragOverIndex(index);
                          }}
                          onDragLeave={() => {
                            if (dragOverIndex === index) setDragOverIndex(null);
                          }}
                          onDrop={(event) => {
                            event.preventDefault();
                            if (dragIndex !== null) move(active, dragIndex, index);
                            setDragIndex(null);
                            setDragOverIndex(null);
                          }}
                          onKeyDown={(event) => handleRowKey(event, active, index)}
                          aria-label={`${formatNumber(index + 1, locale)}. ${contentTitle(file)}`}
                        >
                          <span className="queue-position" aria-hidden="true">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span className="queue-drag" aria-hidden="true" title={t('dragToReorder')}>
                            <GripVertical size={17} />
                          </span>
                          <button
                            type="button"
                            className="queue-cover-button"
                            onClick={() => setDetailFile(file)}
                            aria-label={`${t('preview')} — ${contentTitle(file)}`}
                          >
                            <MediaCover file={file} className="queue-cover" />
                          </button>
                          <span className="queue-copy">
                            <button
                              type="button"
                              className="queue-title-button"
                              onClick={() => startPlayback(file.id, active.itemIds, active.id)}
                              aria-label={`${t('play')} — ${contentTitle(file)}`}
                            >
                              {isCurrent && isPlaying && <span className="queue-equalizer" aria-hidden="true"><i /><i /><i /></span>}
                              {contentTitle(file)}
                            </button>
                            <span className="queue-meta">
                              <span className={`kind-chip kind-${file.kind}`}>
                                <KindIcon kind={file.kind} size={12} />
                                {t(kindLabelKey(file.kind))}
                              </span>
                              <span>{formatBytes(file.size, locale, t)}</span>
                              {file.duration ? <span>{formatClock(file.duration)}</span> : null}
                            </span>
                          </span>
                          <span className="queue-actions">
                            <button
                              type="button"
                              className="queue-play"
                              onClick={() => startPlayback(file.id, active.itemIds, active.id)}
                              aria-label={`${t('play')} — ${contentTitle(file)}`}
                              title={t('play')}
                            >
                              <Play size={15} fill="currentColor" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="icon-button queue-move"
                              onClick={() => move(active, index, index - 1)}
                              disabled={index === 0}
                              aria-label={t('moveUp', { name: contentTitle(file) })}
                              title={t('moveUp', { name: contentTitle(file) })}
                            >
                              <ArrowUp size={15} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="icon-button queue-move"
                              onClick={() => move(active, index, index + 1)}
                              disabled={index === active.itemIds.length - 1}
                              aria-label={t('moveDown', { name: contentTitle(file) })}
                              title={t('moveDown', { name: contentTitle(file) })}
                            >
                              <ArrowDown size={15} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="icon-button icon-button-danger queue-remove"
                              onClick={() => removeFromPlaylist(active.id, file.id)}
                              aria-label={t('removeFromPlaylist', { name: contentTitle(file) })}
                              title={t('removeFromPlaylist', { name: contentTitle(file) })}
                            >
                              <X size={15} aria-hidden="true" />
                            </button>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <p className="keyboard-hint">{t('keyboardHint')}</p>
                </>
              )}
            </section>
          ) : null}
        </div>
      )}

      {createOpen && (
        <PlaylistFormDialog
          onClose={() => setCreateOpen(false)}
          onSaved={(id) => onSelect(id)}
        />
      )}
      {editTarget && (
        <PlaylistFormDialog
          playlist={editTarget}
          onClose={() => setEditTarget(null)}
          onSaved={(id) => onSelect(id)}
        />
      )}
      {deleteTarget && (
        <ConfirmDialog
          title={t('deletePlaylistTitle')}
          text={t('deletePlaylistText', { name: deleteTarget.name })}
          confirmLabel={t('delete')}
          onConfirm={() => {
            deletePlaylist(deleteTarget.id);
            onSelect('');
          }}
          onClose={() => setDeleteTarget(null)}
        />
      )}
      {addFilesTarget && (
        <AddFilesDialog playlist={addFilesTarget} onClose={() => setAddFilesTarget(null)} />
      )}
      {detailFile && (
        <FileDetailsDialog
          file={detailFile}
          onClose={() => setDetailFile(null)}
          onAdd={(file) => {
            setDetailFile(null);
            setAddToPlaylistFile(file);
          }}
        />
      )}
      {addToPlaylistFile && (
        <AddToPlaylistDialog
          file={addToPlaylistFile}
          onClose={() => setAddToPlaylistFile(null)}
        />
      )}
    </div>
  );
}
