import {
  CalendarDays,
  Download,
  Eye,
  Info,
  ListPlus,
  Pause,
  Pencil,
  Play,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  contentDescription,
  contentTitle,
  contentViews,
  formatBytes,
  formatClock,
  formatDateTime,
  formatNumber,
  kindLabelKey,
  sourceLabelKey,
} from '../lib/format';
import { isExternalUrl } from '../lib/catalogue';
import type { MediaFile } from '../types';
import { KindIcon, MediaCover } from './visuals';

interface FileCardProps {
  file: MediaFile;
  queueIds: string[];
  view: 'grid' | 'list';
  onAdd: (file: MediaFile) => void;
  onDelete: (file: MediaFile) => void;
  onDetails: (file: MediaFile) => void;
  onEdit: (file: MediaFile) => void;
  headingLevel?: 'h2' | 'h3';
}

export default function FileCard({
  file,
  queueIds,
  view,
  onAdd,
  onDelete,
  onDetails,
  onEdit,
  headingLevel: Heading = 'h3',
}: FileCardProps) {
  const {
    t,
    locale,
    startPlayback,
    player,
    currentFile,
    isPlaying,
    togglePlayback,
    showToast,
    announce,
    linkStatus,
  } = useApp();
  const isCurrent = currentFile?.id === file.id;
  const playing = isCurrent && isPlaying && file.kind === 'audio';
  const playable = file.kind === 'audio' || file.kind === 'video';
  const isVideoPlaying = isCurrent && file.kind === 'video';
  const title = contentTitle(file);
  const description = contentDescription(file);
  const dead = linkStatus[file.id] === 'dead';
  const handlePrimary = () => {
    if (!playable) {
      onDetails(file);
      return;
    }
    if (isCurrent) {
      togglePlayback();
    } else {
      startPlayback(file.id, queueIds, null);
      announce(`${t('playingAnnounce')} ${title}`);
    }
  };

  const handleDownload = () => {
    if (isExternalUrl(file.url)) {
      // A cross-origin link cannot be force-downloaded, so open it instead.
      window.open(file.url, '_blank', 'noopener,noreferrer');
      showToast(t('downloadOpened'), 'info');
      return;
    }
    const anchor = document.createElement('a');
    anchor.href = file.url;
    anchor.download = file.name;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    showToast(t('downloaded'), 'info');
  };

  return (
    <article
      className={`file-card file-card-${view}${isCurrent ? ' is-current' : ''}${
        dead ? ' is-dead' : ''
      }`}
      aria-label={title}
    >
      <div className="file-card-visual">
        <button
          type="button"
          className="cover-hitarea"
          onClick={handlePrimary}
          title={playable ? t('play') : t('preview')}
        >
          <span className="sr-only">
            {playable
              ? `${isCurrent ? t('togglePlaybackHint') : t('play')} ${title}`
              : `${t('preview')} ${title}`}
          </span>
          <MediaCover file={file} playing={playing} />
          {playable && (
            <span className={`cover-action${isCurrent ? ' is-paused' : ''}`} aria-hidden="true">
              {isCurrent && isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
            </span>
          )}
          {isVideoPlaying && (
            <span className="cover-live-label">
              <i />
              {t('nowPlaying')}
            </span>
          )}
          {file.kind === 'audio' || file.kind === 'video' ? (
            <span className="cover-duration">{formatClock(file.duration ?? 0)}</span>
          ) : null}
        </button>
      </div>

      <div className="file-card-body">
        <div className="file-card-heading">
          <span className={`kind-chip kind-${file.kind}`}>
            <KindIcon kind={file.kind} size={13} />
            {t(kindLabelKey(file.kind))}
          </span>
          <span className={`file-card-source source-${file.source}`}>
            {t(sourceLabelKey(file.source))}
          </span>
          {dead && <span className="file-card-dead">{t('linkDeadBadge')}</span>}
        </div>
        <Heading className="file-name" title={title}>
          {title}
        </Heading>
        {title !== file.name && (
          <span className="file-original-name" dir="auto">
            {file.name}
          </span>
        )}
        {description && <p className="file-description">{description}</p>}
        <div className="file-meta">
          <span>
            <CalendarDays size={13} aria-hidden="true" />
            <time dateTime={file.uploadedAt}>{formatDateTime(file.uploadedAt, locale)}</time>
          </span>
          {file.size > 0 && (
            <>
              <span className="meta-dot" aria-hidden="true" />
              <span>{formatBytes(file.size, locale, t)}</span>
            </>
          )}
          {file.duration ? (
            <>
              <span className="meta-dot" aria-hidden="true" />
              <span>{formatClock(file.duration)}</span>
            </>
          ) : null}
          <span className="meta-dot" aria-hidden="true" />
          <span
            aria-label={t('visitorsCount', { count: formatNumber(contentViews(file), locale) })}
            title={t('visitorsCount', { count: formatNumber(contentViews(file), locale) })}
          >
            <Eye size={13} aria-hidden="true" />
            {formatNumber(contentViews(file), locale)}
          </span>
        </div>

        <div className="file-actions">
          {playable ? (
            <button
              type="button"
              className="button button-tiny button-primary file-play-button"
              onClick={handlePrimary}
            >
              {isCurrent && isPlaying ? (
                <Pause size={14} fill="currentColor" aria-hidden="true" />
              ) : (
                <Play size={14} fill="currentColor" aria-hidden="true" />
              )}
              {isCurrent && isPlaying ? t('pause') : t('play')}
            </button>
          ) : (
            <button type="button" className="button button-tiny button-primary file-play-button" onClick={handleDownload}>
              <Download size={14} aria-hidden="true" />
              {t('download')}
            </button>
          )}
          <button
            type="button"
            className="icon-button"
            onClick={() => onAdd(file)}
            aria-label={`${t('addToPlaylist')} — ${title}`}
            title={t('addToPlaylist')}
          >
            <ListPlus size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={handleDownload}
            aria-label={`${t('download')} — ${title}`}
            title={t('download')}
          >
            <Download size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={() => onEdit(file)}
            aria-label={`${t('editItemDetails')} — ${title}`}
            title={t('editItemDetails')}
          >
            <Pencil size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={() => onDetails(file)}
            aria-label={`${t('preview')} — ${title}`}
            title={t('preview')}
          >
            <Info size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-button icon-button-danger file-delete"
            onClick={() => onDelete(file)}
            aria-label={`${t('deleteFile')} — ${title}`}
            title={t('deleteFile')}
          >
            <Trash2 size={17} aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}
