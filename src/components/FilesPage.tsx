import { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  Grid2X2,
  LayoutList,
  ListFilter,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { MediaFile, MediaKind } from '../types';
import { contentDescription, contentTitle, formatNumber } from '../lib/format';
import FileCard from './FileCard';
import FileFormDialog from './FileFormDialog';
import { AddToPlaylistDialog, ConfirmDialog, FileDetailsDialog } from './dialogs';

type Filter = 'all' | MediaKind;
type Sort = 'newest' | 'oldest' | 'nameAsc' | 'nameDesc' | 'largest' | 'smallest' | 'type';

const filters: Array<{ value: Filter; labelKey: 'filterAll' | 'filterAudio' | 'filterVideo' | 'filterInstallers' | 'filterArchives' | 'filterOther' }> = [
  { value: 'all', labelKey: 'filterAll' },
  { value: 'audio', labelKey: 'filterAudio' },
  { value: 'video', labelKey: 'filterVideo' },
  { value: 'installer', labelKey: 'filterInstallers' },
  { value: 'archive', labelKey: 'filterArchives' },
  { value: 'other', labelKey: 'filterOther' },
];

const sortOptions: Array<{ value: Sort; labelKey: 'sortNewest' | 'sortOldest' | 'sortNameAsc' | 'sortNameDesc' | 'sortLargest' | 'sortSmallest' | 'sortType' }> = [
  { value: 'newest', labelKey: 'sortNewest' },
  { value: 'oldest', labelKey: 'sortOldest' },
  { value: 'nameAsc', labelKey: 'sortNameAsc' },
  { value: 'nameDesc', labelKey: 'sortNameDesc' },
  { value: 'largest', labelKey: 'sortLargest' },
  { value: 'smallest', labelKey: 'sortSmallest' },
  { value: 'type', labelKey: 'sortType' },
];

export default function FilesPage() {
  const {
    t,
    locale,
    files,
    search,
    setSearch,
    deleteFile,
  } = useApp();
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('newest');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [addFile, setAddFile] = useState<MediaFile | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaFile | null>(null);
  const [detailFile, setDetailFile] = useState<MediaFile | null>(null);
  const [editFile, setEditFile] = useState<MediaFile | null>(null);

  const query = search.trim().toLocaleLowerCase(locale);

  const filtered = useMemo(() => {
    const result = files.filter((file) => {
      const matchesFilter = filter === 'all' || file.kind === filter;
      const matchesSearch =
        !query ||
        contentTitle(file).toLocaleLowerCase(locale).includes(query) ||
        file.name.toLocaleLowerCase(locale).includes(query) ||
        contentDescription(file).toLocaleLowerCase(locale).includes(query) ||
        file.mime.toLocaleLowerCase(locale).includes(query);
      return matchesFilter && matchesSearch;
    });

    return result.sort((a, b) => {
      switch (sort) {
        case 'oldest':
          return new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime();
        case 'nameAsc':
          return contentTitle(a).localeCompare(contentTitle(b), locale);
        case 'nameDesc':
          return contentTitle(b).localeCompare(contentTitle(a), locale);
        case 'largest':
          return b.size - a.size;
        case 'smallest':
          return a.size - b.size;
        case 'type':
          return (
            a.kind.localeCompare(b.kind) ||
            contentTitle(a).localeCompare(contentTitle(b), locale)
          );
        case 'newest':
        default:
          return new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime();
      }
    });
  }, [files, filter, locale, query, sort]);

  const queueIds = filtered.map((file) => file.id);
  const filteredCount = formatNumber(filtered.length, locale);
  const hasFilters = Boolean(query) || filter !== 'all';

  const counts: Record<Filter, number> = {
    all: files.length,
    audio: files.filter((file) => file.kind === 'audio').length,
    video: files.filter((file) => file.kind === 'video').length,
    installer: files.filter((file) => file.kind === 'installer').length,
    archive: files.filter((file) => file.kind === 'archive').length,
    other: files.filter((file) => file.kind === 'other').length,
  };

  return (
    <div className="files-page page-stack">
      <header className="page-heading">
        <div>
          <span className="eyebrow">
            <ListFilter size={14} aria-hidden="true" />
            {t('libraryTitle')}
          </span>
          <h1>{t('libraryTitle')}</h1>
          <p>{t('librarySubtitle')}</p>
        </div>
        <div className="heading-actions">
          <span className="heading-count">
            {filtered.length === 1 ? t('fileCountOne') : t('fileCount', { count: filteredCount })}
          </span>
          <button
            type="button"
            className="button button-primary"
            onClick={() => document.getElementById('global-upload-input')?.click()}
          >
            <Plus size={17} aria-hidden="true" />
            {t('uploadFirst')}
          </button>
        </div>
      </header>

      <section className="library-toolbar" aria-label={t('libraryTitle')}>
        <div className="filter-tabs" role="group" aria-label={t('typeLabel')}>
          {filters.map((item) => (
            <button
              key={item.value}
              type="button"
              className={filter === item.value ? 'is-active' : ''}
              aria-pressed={filter === item.value}
              onClick={() => setFilter(item.value)}
            >
              {t(item.labelKey)}
              <span aria-hidden="true">{formatNumber(counts[item.value], locale)}</span>
            </button>
          ))}
        </div>

        <div className="toolbar-controls">
          <div className="search-field">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('searchPlaceholder')}
              aria-label={t('search')}
            />
            {search && (
              <button
                type="button"
                className="search-clear"
                onClick={() => setSearch('')}
                aria-label={t('clearFilters')}
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          <label className="select-field">
            <ArrowDownUp size={15} aria-hidden="true" />
            <span className="sr-only">{t('sortLabel')}</span>
            <select value={sort} onChange={(event) => setSort(event.target.value as Sort)} aria-label={t('sortLabel')}>
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {t(option.labelKey)}
                </option>
              ))}
            </select>
          </label>

          <div className="view-toggle" role="group" aria-label={`${t('viewGrid')} / ${t('viewList')}`}>
            <button
              type="button"
              className={view === 'grid' ? 'is-active' : ''}
              aria-pressed={view === 'grid'}
              onClick={() => setView('grid')}
              aria-label={t('viewGrid')}
              title={t('viewGrid')}
            >
              <Grid2X2 size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={view === 'list' ? 'is-active' : ''}
              aria-pressed={view === 'list'}
              onClick={() => setView('list')}
              aria-label={t('viewList')}
              title={t('viewList')}
            >
              <LayoutList size={17} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state-icon" aria-hidden="true">
            <Search size={26} />
          </span>
          <h2>{t('noFilesTitle')}</h2>
          <p>{t('noFilesText')}</p>
          {hasFilters && (
            <button
              type="button"
              className="button button-secondary"
              onClick={() => {
                setSearch('');
                setFilter('all');
              }}
            >
              {t('clearFilters')}
            </button>
          )}
        </div>
      ) : (
        <div className={`file-grid file-grid-${view}`}>
          {filtered.map((file) => (
            <FileCard
              key={file.id}
              file={file}
              queueIds={queueIds}
              view={view}
              headingLevel="h2"
              onAdd={setAddFile}
              onDelete={setDeleteTarget}
              onDetails={setDetailFile}
              onEdit={setEditFile}
            />
          ))}
        </div>
      )}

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
