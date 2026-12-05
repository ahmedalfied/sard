import { useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { FilePlus2, ImagePlus, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { detectKind, formatBytes, makeId } from '../lib/format';
import type { MediaFile, UploadItem } from '../types';
import ImagePicker from './ImagePicker';
import Modal from './Modal';
import { KindIcon } from './visuals';

interface Draft {
  key: string;
  file: File | null;
  title: string;
  description: string;
  image: string;
}

function draftForFile(file: File): Draft {
  return {
    key: makeId('draft'),
    file,
    title: file.name.replace(/\.[^.]+$/, ''),
    description: '',
    image: '',
  };
}

export default function FileFormDialog({
  file,
  initialFiles = [],
  onClose,
}: {
  file?: MediaFile;
  initialFiles?: File[];
  onClose: () => void;
}) {
  const { t, locale, uploadFiles, updateFile } = useApp();
  const id = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [drafts, setDrafts] = useState<Draft[]>(() => {
    if (file) {
      return [
        {
          key: file.id,
          file: null,
          title: file.title ?? '',
          description: file.description ?? '',
          image: file.image ?? '',
        },
      ];
    }
    return initialFiles.map(draftForFile);
  });
  const [error, setError] = useState('');
  const editing = Boolean(file);

  const updateDraft = (key: string, patch: Partial<Draft>) => {
    setDrafts((current) =>
      current.map((draft) => (draft.key === key ? { ...draft, ...patch } : draft)),
    );
  };

  const addFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (selected.length === 0) return;
    setDrafts((current) => [...current, ...selected.map(draftForFile)]);
    setError('');
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (editing && file) {
      const draft = drafts[0];
      updateFile(file.id, {
        title: draft?.title ?? '',
        description: draft?.description ?? '',
        image: draft?.image ?? '',
      });
      onClose();
      return;
    }

    if (drafts.length === 0) {
      setError(t('fileRequired'));
      fileInputRef.current?.click();
      return;
    }

    const items: UploadItem[] = drafts
      .filter((draft): draft is Draft & { file: File } => Boolean(draft.file))
      .map((draft) => ({
        file: draft.file,
        title: draft.title,
        description: draft.description,
        image: draft.image,
      }));

    if (items.length === 0) {
      setError(t('fileRequired'));
      return;
    }

    void uploadFiles(items);
    onClose();
  };

  return (
    <Modal
      title={editing ? t('editFileDetails') : t('addFileDetailsTitle')}
      description={editing ? t('fileTitleHint') : t('addFileDetailsHint')}
      eyebrow={t('fileDetails')}
      onClose={onClose}
      size="large"
      footer={
        <>
          <span className="selection-count">
            {editing
              ? file?.name
              : drafts.length === 1
                ? t('uploadDetailsSummaryOne')
                : t('uploadDetailsSummary', { count: drafts.length })}
          </span>
          <button type="button" className="button button-ghost" onClick={onClose}>
            {t('cancel')}
          </button>
          <button type="submit" className="button button-primary" form={`${id}-form`}>
            {editing ? t('saveDetails') : t('addSelectedFiles')}
          </button>
        </>
      }
    >
      <form id={`${id}-form`} className="stack-form" onSubmit={submit} noValidate>
        {editing && file ? (
          <div className="upload-draft-file">
            <span className="upload-draft-kind" aria-hidden="true">
              <KindIcon kind={file.kind} size={16} />
            </span>
            <span className="upload-draft-file-copy">
              <strong>{file.name}</strong>
              <small>{formatBytes(file.size, locale, t)}</small>
            </span>
          </div>
        ) : (
          <div className="upload-draft-toolbar">
            <div>
              <strong>{t('addFileDetailsTitle')}</strong>
              <small>{t('addFileDetailsHint')}</small>
            </div>
            <button
              type="button"
              className="button button-secondary button-small"
              onClick={() => fileInputRef.current?.click()}
            >
              <Plus size={15} aria-hidden="true" />
              {t('chooseFile')}
            </button>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-label={t('chooseFile')}
          onChange={addFiles}
        />

        {!editing && drafts.length === 0 && (
          <div className="upload-draft-empty">
            <ImagePlus size={25} aria-hidden="true" />
            <p>{t('fileRequired')}</p>
            <button
              type="button"
              className="button button-secondary button-small"
              onClick={() => fileInputRef.current?.click()}
            >
              <FilePlus2 size={15} aria-hidden="true" />
              {t('chooseFile')}
            </button>
          </div>
        )}

        {drafts.map((draft, index) => (
          <section className="upload-draft" key={draft.key} aria-labelledby={`${id}-${index}-file`}>
            <div className="upload-draft-head">
              <span className="upload-draft-kind" aria-hidden="true">
                <KindIcon
                  kind={draft.file ? detectKind(draft.file) : file?.kind ?? 'other'}
                  size={15}
                />
              </span>
              <span className="upload-draft-file-copy" id={`${id}-${index}-file`}>
                <strong>{draft.file?.name ?? file?.name}</strong>
                <small>{draft.file ? formatBytes(draft.file.size, locale, t) : ''}</small>
              </span>
              {!editing && (
                <button
                  type="button"
                  className="icon-button icon-button-danger"
                  onClick={() =>
                    setDrafts((current) => current.filter((entry) => entry.key !== draft.key))
                  }
                  aria-label={`${t('removeSelectedFile')} — ${draft.file?.name ?? ''}`}
                  title={t('removeSelectedFile')}
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="field">
              <label htmlFor={`${id}-${index}-title`}>
                {t('fileTitle')} <span className="label-optional">({t('optional')})</span>
              </label>
              <input
                id={`${id}-${index}-title`}
                className="text-input"
                value={draft.title}
                onChange={(event) => updateDraft(draft.key, { title: event.target.value })}
                placeholder={draft.file?.name ?? file?.name ?? t('fileTitlePlaceholder')}
                maxLength={120}
                aria-describedby={`${id}-${index}-title-hint`}
              />
              <p className="field-hint" id={`${id}-${index}-title-hint`}>
                {t('fileTitleHint')}
              </p>
            </div>

            <ImagePicker
              value={draft.image}
              onChange={(image) => updateDraft(draft.key, { image })}
            />

            <div className="field">
              <label htmlFor={`${id}-${index}-description`}>
                {t('fileDescription')} <span className="label-optional">({t('optional')})</span>
              </label>
              <textarea
                id={`${id}-${index}-description`}
                className="text-input"
                rows={3}
                value={draft.description}
                onChange={(event) => updateDraft(draft.key, { description: event.target.value })}
                placeholder={t('fileDescriptionPlaceholder')}
                maxLength={600}
              />
            </div>
          </section>
        ))}

        {!editing && drafts.length > 0 && (
          <button
            type="button"
            className="button button-ghost button-small upload-draft-add"
            onClick={() => fileInputRef.current?.click()}
          >
            <Plus size={15} aria-hidden="true" />
            {t('addAnotherFile')}
          </button>
        )}

        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
