import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Check, Download, Eye, ListPlus, Pencil, Play, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  contentDescription,
  contentTitle,
  contentViews,
  formatBytes,
  formatDateTime,
  formatClock,
  formatNumber,
  formatDate,
  kindLabelKey,
  sourceLabelKey,
} from '../lib/format';
import { estimatedExpiry, hostOf, isExternalUrl } from '../lib/catalogue';
import type { MediaFile, Playlist } from '../types';
import ImagePicker from './ImagePicker';
import Modal from './Modal';
import { KindIcon, MediaCover, PlaylistMosaic } from './visuals';

export function ConfirmDialog({
  title,
  text,
  confirmLabel,
  onConfirm,
  onClose,
  danger = true,
}: {
  title: string;
  text: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
  danger?: boolean;
}) {
  const { t } = useApp();
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    window.setTimeout(() => confirmRef.current?.focus(), 60);
  }, []);

  return (
    <Modal
      title={title}
      onClose={onClose}
      size="small"
      footer={
        <>
          <button type="button" className="button button-ghost" onClick={onClose}>
            {t('cancel')}
          </button>
          <button
            ref={confirmRef}
            type="button"
            className={`button ${danger ? 'button-danger' : 'button-primary'}`}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {danger && <Trash2 size={16} aria-hidden="true" />}
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="dialog-copy">{text}</p>
    </Modal>
  );
}

export function FileDetailsDialog({
  file: initialFile,
  onClose,
  onAdd,
  onEdit,
}: {
  file: MediaFile;
  onClose: () => void;
  onAdd: (file: MediaFile) => void;
  onEdit?: (file: MediaFile) => void;
}) {
  const { t, locale, files, startPlayback, showToast, registerView } = useApp();
  const file = files.find((entry) => entry.id === initialFile.id) ?? initialFile;

  useEffect(() => {
    registerView('file', file.id);
  }, [file.id, registerView]);

  const download = () => {
    const anchor = document.createElement('a');
    anchor.href = file.url;
    anchor.download = file.name;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    showToast(t('downloaded'), 'info');
  };

  return (
    <Modal
      title={t('fileDetails')}
      description={contentTitle(file)}
      eyebrow={t(kindLabelKey(file.kind))}
      onClose={onClose}
      size="medium"
      footer={
        <>
          {onEdit && (
            <button
              type="button"
              className="button button-ghost"
              onClick={() => onEdit(file)}
            >
              <Pencil size={16} aria-hidden="true" />
              {t('editItemDetails')}
            </button>
          )}
          <button type="button" className="button button-ghost" onClick={() => onAdd(file)}>
            <ListPlus size={16} aria-hidden="true" />
            {t('addToPlaylist')}
          </button>
          {(file.kind === 'audio' || file.kind === 'video') && (
            <button
              type="button"
              className="button button-secondary"
              onClick={() => {
                startPlayback(file.id);
                onClose();
              }}
            >
              <Play size={16} fill="currentColor" aria-hidden="true" />
              {t('play')}
            </button>
          )}
          <button type="button" className="button button-primary" onClick={download}>
            <Download size={16} aria-hidden="true" />
            {t('download')}
          </button>
        </>
      }
    >
      <div className="file-detail-hero">
        <MediaCover file={file} className="detail-cover" />
        <div className="file-detail-heading">
          <span className={`kind-chip kind-${file.kind}`}>
            <KindIcon kind={file.kind} size={13} />
            {t(kindLabelKey(file.kind))}
          </span>
          <h3>{contentTitle(file)}</h3>
          {contentTitle(file) !== file.name && <small className="detail-filename">{file.name}</small>}
          <p>{t(file.source === 'seed' ? 'sample' : 'local')}</p>
        </div>
      </div>
      {contentDescription(file) && (
        <p className="detail-description">{contentDescription(file)}</p>
      )}
      <dl className="detail-grid">
        <div>
          <dt>{t('fileSize')}</dt>
          <dd>{formatBytes(file.size, locale, t)}</dd>
        </div>
        <div>
          <dt>{t('uploadedOn')}</dt>
          <dd>
            <time dateTime={file.uploadedAt}>{formatDateTime(file.uploadedAt, locale)}</time>
          </dd>
        </div>
        <div>
          <dt>{t('mimeType')}</dt>
          <dd dir="ltr">{file.mime || t('unknown')}</dd>
        </div>
        <div>
          <dt>{t('sourceLabel')}</dt>
          <dd>{t(sourceLabelKey(file.source))}</dd>
        </div>
        {isExternalUrl(file.url) && (
          <div>
            <dt>{t('fileLink')}</dt>
            <dd dir="ltr">
              <a href={file.url} target="_blank" rel="noreferrer noopener">
                {hostOf(file.url) || t('openLink')}
              </a>
            </dd>
          </div>
        )}
        {estimatedExpiry(file) && (
          <div>
            <dt>{t('linkExpiry')}</dt>
            <dd>
              {estimatedExpiry(file)!.getTime() < Date.now()
                ? t('linkExpired')
                : t('linkExpiresOn', {
                    date: formatDate(estimatedExpiry(file)!.toISOString(), locale),
                  })}
            </dd>
          </div>
        )}
        <div>
          <dt>{t('visitorsLabel')}</dt>
          <dd className="detail-views">
            <Eye size={14} aria-hidden="true" />
            {formatNumber(contentViews(file), locale)}
          </dd>
        </div>
        {file.duration ? (
          <div>
            <dt>{t('duration')}</dt>
            <dd>{formatClock(file.duration)}</dd>
          </div>
        ) : null}
      </dl>
    </Modal>
  );
}

export function AddToPlaylistDialog({
  file,
  onClose,
}: {
  file: MediaFile;
  onClose: () => void;
}) {
  const { t, locale, playlists, files, addFilesToPlaylist, removeFromPlaylist } = useApp();

  return (
    <Modal
      title={t('addToPlaylistTitle')}
      description={t('addToPlaylistHint', { name: contentTitle(file) })}
      onClose={onClose}
      size="medium"
      footer={
        <button type="button" className="button button-primary" onClick={onClose}>
          {t('done')}
        </button>
      }
    >
      {playlists.length === 0 ? (
        <div className="dialog-empty">
          <ListPlus size={24} aria-hidden="true" />
          <p>{t('emptyPlaylistsText')}</p>
        </div>
      ) : (
        <ul className="playlist-picker">
          {playlists.map((playlist) => {
            const checked = playlist.itemIds.includes(file.id);
            const playlistFiles = playlist.itemIds
              .map((id) => files.find((candidate) => candidate.id === id))
              .filter((candidate): candidate is MediaFile => Boolean(candidate));
            return (
              <li key={playlist.id}>
                <label className={`playlist-pick-row${checked ? ' is-checked' : ''}`}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => {
                      if (checked) removeFromPlaylist(playlist.id, file.id);
                      else addFilesToPlaylist(playlist.id, [file.id]);
                    }}
                  />
                  <span className="pick-check" aria-hidden="true">
                    {checked && <Check size={13} />}
                  </span>
                  <PlaylistMosaic
                    files={playlistFiles}
                    image={playlist.image}
                    className="pick-mosaic"
                  />
                  <span className="pick-copy">
                    <strong>{playlist.name}</strong>
                    <small>
                      {new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-US').format(playlist.itemIds.length)}{' '}
                      {playlist.itemIds.length === 1 ? t('item') : t('items')}
                    </small>
                  </span>
                  {checked && <span className="pick-status">{t('inPlaylist')}</span>}
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}

export function PlaylistFormDialog({
  playlist,
  onClose,
  onSaved,
}: {
  playlist?: Playlist;
  onClose: () => void;
  onSaved?: (id: string) => void;
}) {
  const { t, createPlaylist, updatePlaylist } = useApp();
  const [name, setName] = useState(playlist?.name ?? '');
  const [description, setDescription] = useState(playlist?.description ?? '');
  const [image, setImage] = useState(playlist?.image ?? '');
  const [error, setError] = useState('');
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    window.setTimeout(() => inputRef.current?.focus(), 60);
  }, []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setError(t('nameRequired'));
      inputRef.current?.focus();
      return;
    }
    if (playlist) {
      updatePlaylist(playlist.id, { name, description, image });
      onSaved?.(playlist.id);
    } else {
      const id = createPlaylist(name, description, image);
      onSaved?.(id);
    }
    onClose();
  };

  return (
    <Modal
      title={playlist ? t('editPlaylist') : t('newPlaylist')}
      onClose={onClose}
      size="small"
      footer={
        <>
          <button type="button" className="button button-ghost" onClick={onClose}>
            {t('cancel')}
          </button>
          <button type="submit" className="button button-primary" form={`${id}-form`}>
            {playlist ? t('saveChanges') : t('createPlaylistButton')}
          </button>
        </>
      }
    >
      <form id={`${id}-form`} className="stack-form" onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor={`${id}-name`}>{t('playlistName')}</label>
          <input
            ref={inputRef}
            id={`${id}-name`}
            className={error ? 'text-input has-error' : 'text-input'}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (error) setError('');
            }}
            placeholder={t('playlistNamePlaceholder')}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-name-error` : undefined}
            maxLength={80}
          />
          {error && (
            <p className="field-error" id={`${id}-name-error`} role="alert">
              {error}
            </p>
          )}
        </div>
        <div className="field">
          <label htmlFor={`${id}-description`}>
            {t('playlistDescription')} <span className="label-optional">({t('optional')})</span>
          </label>
          <textarea
            id={`${id}-description`}
            className="text-input"
            rows={3}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder={t('playlistDescriptionPlaceholder')}
            maxLength={600}
          />
        </div>
        <ImagePicker value={image} onChange={setImage} />
      </form>
    </Modal>
  );
}

export function AddFilesDialog({
  playlist,
  onClose,
}: {
  playlist: Playlist;
  onClose: () => void;
}) {
  const { t, locale, files, addFilesToPlaylist } = useApp();
  const [selected, setSelected] = useState<string[]>([]);
  const available = files.filter((file) => !playlist.itemIds.includes(file.id));
  const allSelected = available.length > 0 && selected.length === available.length;

  const toggle = (id: string) => {
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  };

  return (
    <Modal
      title={t('addFilesTitle', { name: playlist.name })}
      description={t('addFilesHint')}
      onClose={onClose}
      size="large"
      footer={
        <>
          <span className="selection-count">
            {t('addFilesCount', {
              count: new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-US').format(selected.length),
            })}
          </span>
          <button type="button" className="button button-ghost" onClick={onClose}>
            {t('cancel')}
          </button>
          <button
            type="button"
            className="button button-primary"
            disabled={selected.length === 0}
            onClick={() => {
              addFilesToPlaylist(playlist.id, selected);
              onClose();
            }}
          >
            <ListPlus size={16} aria-hidden="true" />
            {t('addSelected')}
          </button>
        </>
      }
    >
      {available.length === 0 ? (
        <div className="dialog-empty">
          <Check size={26} aria-hidden="true" />
          <p>{t('noAvailableFiles')}</p>
        </div>
      ) : (
        <div className="add-files-dialog">
          <div className="add-files-toolbar">
            <button
              type="button"
              className="text-button"
              onClick={() => setSelected(allSelected ? [] : available.map((file) => file.id))}
            >
              {allSelected ? t('deselectAll') : t('selectAll')}
            </button>
            <span>{t('fileCount', { count: new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-US').format(available.length) })}</span>
          </div>
          <ul className="file-pick-list">
            {available.map((file) => {
              const checked = selected.includes(file.id);
              return (
                <li key={file.id}>
                  <label className={`file-pick-row${checked ? ' is-checked' : ''}`}>
                    <input type="checkbox" checked={checked} onChange={() => toggle(file.id)} />
                    <span className="pick-check" aria-hidden="true">
                      {checked && <Check size={13} />}
                    </span>
                    <MediaCover file={file} className="pick-file-cover" />
                    <span className="pick-file-copy">
                      <strong>{contentTitle(file)}</strong>
                      <small>
                        {t(kindLabelKey(file.kind))} · {formatBytes(file.size, locale, t)}
                      </small>
                    </span>
                    {file.duration ? <span className="pick-duration">{formatClock(file.duration)}</span> : null}
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Modal>
  );
}
