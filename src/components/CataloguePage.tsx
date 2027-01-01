import { useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  ClipboardCopy,
  Download,
  ExternalLink,
  Link2,
  ListPlus,
  LoaderCircle,
  Pencil,
  RefreshCw,
  ShieldAlert,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { estimatedExpiry, hostOf, isExternalUrl } from '../lib/catalogue';
import {
  contentTitle,
  formatDate,
  formatNumber,
  kindLabelKey,
  sourceLabelKey,
} from '../lib/format';
import type { MediaFile } from '../types';
import FileFormDialog from './FileFormDialog';
import { AddToPlaylistDialog, ConfirmDialog } from './dialogs';
import { KindIcon, MediaCover } from './visuals';

const REPO_FILE_URL = 'https://github.com/ahmedalfied/sard/blob/main/public/catalogue.json';

export default function CataloguePage() {
  const {
    t,
    locale,
    files,
    playlists,
    catalogue,
    linkStatus,
    checkLink,
    addLinkItem,
    deleteFile,
    downloadCatalogue,
    copyCatalogue,
    catalogueJson,
    reloadCatalogue,
    showToast,
  } = useApp();

  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [playlistId, setPlaylistId] = useState('');
  const [error, setError] = useState('');
  const [editTarget, setEditTarget] = useState<MediaFile | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaFile | null>(null);
  const [addTarget, setAddTarget] = useState<MediaFile | null>(null);
  const [jsonOpen, setJsonOpen] = useState(false);
  const jsonPreview = useMemo(() => catalogueJson(), [catalogueJson]);

  const published = useMemo(() => files.filter((file) => file.source !== 'local'), [files]);
  const drafts = published.filter((file) => file.source === 'link');
  const live = published.filter((file) => file.source !== 'link');
  const localOnly = files.length - published.length;
  const count = (value: number) => formatNumber(value, locale);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const raw = url.trim();
    if (!/^https?:\/\/\S+/i.test(raw)) {
      setError(t('linkUrlInvalid'));
      return;
    }
    setError('');
    addLinkItem({ url: raw, title, description, playlistId: playlistId || undefined });
    setUrl('');
    setTitle('');
    setDescription('');
  };

  const statusLabel = (file: MediaFile) => {
    const status = linkStatus[file.id];
    if (!isExternalUrl(file.url)) return null;
    if (status === 'checking') {
      return (
        <span className="catalogue-status is-checking">
          <LoaderCircle size={13} className="spin" aria-hidden="true" />
          {t('linkChecking')}
        </span>
      );
    }
    if (status === 'ok') {
      return (
        <span className="catalogue-status is-ok">
          <CheckCircle2 size={13} aria-hidden="true" />
          {t('linkOk')}
        </span>
      );
    }
    if (status === 'dead') {
      return (
        <span className="catalogue-status is-dead">
          <ShieldAlert size={13} aria-hidden="true" />
          {t('linkDead')}
        </span>
      );
    }
    if (status === 'unknown') {
      return <span className="catalogue-status is-unknown">{t('linkUnknown')}</span>;
    }
    return null;
  };

  const renderRow = (file: MediaFile) => {
    const expiry = estimatedExpiry(file);
    const expired = expiry ? expiry.getTime() < Date.now() : false;
    return (
      <div className="catalogue-row" key={file.id}>
        <MediaCover file={file} className="queue-cover" />
        <div className="catalogue-copy">
          <span className="catalogue-row-top">
            <strong dir="auto">{contentTitle(file)}</strong>
            <span className={`kind-chip kind-${file.kind}`}>
              <KindIcon kind={file.kind} size={12} />
              {t(kindLabelKey(file.kind))}
            </span>
            <span className={`source-chip source-${file.source}`}>
              {t(sourceLabelKey(file.source))}
            </span>
          </span>
          <span className="catalogue-row-meta">
            {isExternalUrl(file.url) ? (
              <a href={file.url} target="_blank" rel="noreferrer noopener" dir="ltr">
                <ExternalLink size={12} aria-hidden="true" />
                {hostOf(file.url) || file.url}
              </a>
            ) : (
              <span dir="ltr">{file.url}</span>
            )}
            {expiry && (
              <span className={expired ? 'catalogue-expiry is-expired' : 'catalogue-expiry'}>
                {expired
                  ? t('linkExpired')
                  : t('linkExpiresOn', { date: formatDate(expiry.toISOString(), locale) })}
              </span>
            )}
          </span>
          {file.description && <p className="catalogue-description">{file.description}</p>}
          {statusLabel(file)}
        </div>
        <div className="catalogue-actions">
          {isExternalUrl(file.url) && (
            <button
              type="button"
              className="button button-ghost button-small"
              onClick={() => void checkLink(file.id)}
              disabled={linkStatus[file.id] === 'checking'}
            >
              <RefreshCw size={14} aria-hidden="true" />
              {t('linkCheck')}
            </button>
          )}
          <button
            type="button"
            className="icon-button"
            onClick={() => setEditTarget(file)}
            aria-label={`${t('editItemDetails')} — ${contentTitle(file)}`}
            title={t('editItemDetails')}
          >
            <Pencil size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={() => setAddTarget(file)}
            aria-label={`${t('addToPlaylist')} — ${contentTitle(file)}`}
            title={t('addToPlaylist')}
          >
            <ListPlus size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-button icon-button-danger"
            onClick={() => setDeleteTarget(file)}
            aria-label={`${t('removeFromCatalogue')} — ${contentTitle(file)}`}
            title={t('removeFromCatalogue')}
          >
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="catalogue-page page-stack">
      <header className="page-heading">
        <div>
          <span className="eyebrow">
            <UploadCloud size={14} aria-hidden="true" />
            {t('catalogueEyebrow')}
          </span>
          <h1>{t('catalogueTitle')}</h1>
          <p>{t('catalogueSubtitle')}</p>
        </div>
        <div className="heading-actions">
          <span className="heading-count">
            {t('catalogueCountPublished', { count: count(published.length) })}
          </span>
          <button type="button" className="button button-primary" onClick={downloadCatalogue}>
            <Download size={16} aria-hidden="true" />
            {t('catalogueDownload')}
          </button>
          <button
            type="button"
            className="button button-secondary"
            onClick={() => void copyCatalogue()}
          >
            <ClipboardCopy size={16} aria-hidden="true" />
            {t('catalogueCopy')}
          </button>
        </div>
      </header>

      <section className={`catalogue-status-bar is-${catalogue.status}`} aria-live="polite">
        <span className="catalogue-status-dot" aria-hidden="true" />
        <div>
          <strong>
            {catalogue.status === 'ready'
              ? t('catalogueLoaded')
              : catalogue.status === 'loading'
                ? t('catalogueLoading')
                : t('catalogueFallback')}
          </strong>
          {catalogue.updatedAt && (
            <small>{t('catalogueUpdated', { date: formatDate(catalogue.updatedAt, locale) })}</small>
          )}
        </div>
        <button
          type="button"
          className="button button-ghost button-small"
          onClick={() => void reloadCatalogue()}
        >
          <RefreshCw size={14} aria-hidden="true" />
          {t('catalogueReload')}
        </button>
      </section>

      <section className="catalogue-how">
        <h2>{t('catalogueHowTitle')}</h2>
        <ol>
          <li>{t('catalogueStep1')}</li>
          <li>{t('catalogueStep2')}</li>
          <li>{t('catalogueStep3')}</li>
        </ol>
        <a className="catalogue-repo-link" href={REPO_FILE_URL} target="_blank" rel="noreferrer noopener">
          <ExternalLink size={13} aria-hidden="true" />
          public/catalogue.json
        </a>
      </section>

      <section className="catalogue-add" aria-labelledby="catalogue-add-title">
        <div className="catalogue-add-head">
          <span className="catalogue-add-icon" aria-hidden="true">
            <Link2 size={18} />
          </span>
          <div>
            <h2 id="catalogue-add-title">{t('addFromLinkTitle')}</h2>
            <p>{t('addFromLinkHint')}</p>
          </div>
        </div>
        <form className="catalogue-add-form" onSubmit={submit} noValidate>
          <div className="field">
            <label htmlFor="catalogue-url">{t('linkFieldLabel')}</label>
            <input
              id="catalogue-url"
              className="text-input"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder={t('linkFieldPlaceholder')}
              dir="ltr"
              inputMode="url"
              autoComplete="off"
            />
            <p className="field-hint">{t('linkFieldHint')}</p>
          </div>
          <div className="catalogue-add-grid">
            <div className="field">
              <label htmlFor="catalogue-title">
                {t('fileTitle')} <span className="label-optional">({t('optional')})</span>
              </label>
              <input
                id="catalogue-title"
                className="text-input"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder={t('fileTitlePlaceholder')}
                maxLength={120}
              />
            </div>
            <div className="field">
              <label htmlFor="catalogue-library">
                {t('linkLibraryLabel')} <span className="label-optional">({t('optional')})</span>
              </label>
              <select
                id="catalogue-library"
                className="text-input"
                value={playlistId}
                onChange={(event) => setPlaylistId(event.target.value)}
              >
                <option value="">{t('linkNoLibrary')}</option>
                {playlists.map((playlist) => (
                  <option key={playlist.id} value={playlist.id}>
                    {playlist.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="field">
            <label htmlFor="catalogue-description">
              {t('fileDescription')} <span className="label-optional">({t('optional')})</span>
            </label>
            <textarea
              id="catalogue-description"
              className="text-input"
              rows={2}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder={t('fileDescriptionPlaceholder')}
              maxLength={600}
            />
          </div>
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="button button-primary">
            <Link2 size={16} aria-hidden="true" />
            {t('linkAdd')}
          </button>
        </form>
      </section>

      <section className="catalogue-list" aria-labelledby="catalogue-items-title">
        <div className="catalogue-list-head">
          <h2 id="catalogue-items-title">{t('catalogueItemsTitle')}</h2>
          <span>{t('catalogueItemsCount', { count: count(live.length) })}</span>
        </div>
        {live.length === 0 ? (
          <div className="empty-card">
            <UploadCloud size={24} aria-hidden="true" />
            <p>{t('catalogueEmpty')}</p>
          </div>
        ) : (
          <div className="catalogue-rows">{live.map(renderRow)}</div>
        )}
      </section>

      {drafts.length > 0 && (
        <section className="catalogue-list" aria-labelledby="catalogue-drafts-title">
          <div className="catalogue-list-head">
            <h2 id="catalogue-drafts-title">{t('catalogueDraftsTitle')}</h2>
            <span>{t('catalogueDraftsCount', { count: count(drafts.length) })}</span>
          </div>
          <p className="catalogue-note">{t('catalogueDraftsNote')}</p>
          <div className="catalogue-rows">{drafts.map(renderRow)}</div>
        </section>
      )}

      {localOnly > 0 && (
        <p className="catalogue-note catalogue-note-warn">
          {t('catalogueLocalNote', { count: count(localOnly) })}
        </p>
      )}

      <section className="catalogue-json">
        <button
          type="button"
          className="catalogue-json-toggle"
          onClick={() => setJsonOpen((open) => !open)}
          aria-expanded={jsonOpen}
        >
          {jsonOpen ? t('hideJson') : t('showJson')}
        </button>
        {jsonOpen && (
          <>
            <p className="catalogue-note">{t('catalogueJsonHint')}</p>
            <textarea
              className="catalogue-json-area"
              readOnly
              rows={14}
              dir="ltr"
              value={jsonPreview}
              aria-label={t('catalogueJsonTitle')}
              onFocus={(event) => event.currentTarget.select()}
            />
          </>
        )}
      </section>

      {editTarget && <FileFormDialog file={editTarget} onClose={() => setEditTarget(null)} />}
      {addTarget && <AddToPlaylistDialog file={addTarget} onClose={() => setAddTarget(null)} />}
      {deleteTarget && (
        <ConfirmDialog
          title={t('removeFromCatalogueTitle')}
          text={t('removeFromCatalogueText', { name: contentTitle(deleteTarget) })}
          confirmLabel={t('delete')}
          onConfirm={() => {
            deleteFile(deleteTarget.id);
            showToast(t('removedFromCatalogue'), 'info');
          }}
          onClose={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
