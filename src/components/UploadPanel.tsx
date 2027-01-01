import { useRef, useState, type DragEvent } from 'react';
import { intlOf } from '../lib/locale';
import {
  CheckCircle2,
  CloudUpload,
  FilePlus2,
  LoaderCircle,
  UploadCloud,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import FileFormDialog from './FileFormDialog';
import { KindIcon } from './visuals';

export default function UploadPanel() {
  const { t, uploads, dismissUpload, locale } = useApp();
  const [dragging, setDragging] = useState(false);
  const [formFiles, setFormFiles] = useState<File[] | null>(null);
  const dragDepth = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      setFormFiles(Array.from(event.dataTransfer.files));
    }
  };

  const percent = (value: number) =>
    new Intl.NumberFormat(intlOf(locale), {
      maximumFractionDigits: 0,
    }).format(value);

  return (
    <section className="upload-panel" aria-labelledby="upload-title">
      <div className="upload-panel-copy">
        <span className="upload-panel-icon" aria-hidden="true">
          <CloudUpload size={21} />
        </span>
        <div>
          <h2 id="upload-title">{t('uploadTitle')}</h2>
          <p>{t('uploadSubtitle')}</p>
        </div>
      </div>

      <div
        className={`dropzone${dragging ? ' is-dragging' : ''}`}
        onDragEnter={(event) => {
          event.preventDefault();
          dragDepth.current += 1;
          setDragging(true);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = 'copy';
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          dragDepth.current -= 1;
          if (dragDepth.current <= 0) {
            dragDepth.current = 0;
            setDragging(false);
          }
        }}
        onDrop={handleDrop}
      >
        <span className="dropzone-icon" aria-hidden="true">
          {dragging ? <UploadCloud size={24} /> : <CloudUpload size={24} />}
        </span>
        <div className="dropzone-copy">
          <strong>{dragging ? t('dragActive') : t('dropTitle')}</strong>
          <span>{t('dropHint')}</span>
        </div>
        <span className="dropzone-actions">
          <button type="button" className="button button-primary button-small" onClick={() => inputRef.current?.click()}>
            {t('browseFiles')}
          </button>
          <button
            type="button"
            className="button button-ghost button-small"
            onClick={() => setFormFiles([])}
          >
            <FilePlus2 size={15} aria-hidden="true" />
            {t('addFileDetails')}
          </button>
        </span>
        <input
          ref={inputRef}
          id="upload-input"
          type="file"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-label={t('browseFiles')}
          onChange={(event) => {
            if (event.target.files && event.target.files.length > 0) {
              setFormFiles(Array.from(event.target.files));
            }
            event.target.value = '';
          }}
        />
        <span className="dropzone-formats" aria-hidden="true">
          {t('supportedFiles')}
        </span>
      </div>

      {uploads.length > 0 && (
        <div className="upload-tray" aria-label={t('uploadProgressLabel')}>
          {uploads.map((upload) => (
            <div key={upload.id} className={`upload-row upload-${upload.status}`}>
              <span className="upload-row-icon" aria-hidden="true">
                {upload.status === 'done' ? (
                  <CheckCircle2 size={18} />
                ) : upload.status === 'error' ? (
                  <X size={18} />
                ) : (
                  <LoaderCircle size={18} className="spin" />
                )}
              </span>
              <div className="upload-row-main">
                <div className="upload-row-top">
                  <span className="upload-name">
                    <KindIcon kind={upload.kind} size={13} />
                    {upload.name}
                  </span>
                  <span className="upload-status">
                    {upload.status === 'done'
                      ? t('uploadComplete')
                      : upload.status === 'error'
                        ? t('uploadFailed')
                        : `${percent(upload.progress)}%`}
                  </span>
                </div>
                <div
                  className="upload-bar"
                  role="progressbar"
                  aria-label={`${t('uploadProgressLabel')} — ${upload.name}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={upload.progress}
                  aria-valuetext={`${percent(upload.progress)}%`}
                >
                  <span style={{ width: `${upload.progress}%` }} />
                </div>
              </div>
              <button
                type="button"
                className="icon-button upload-dismiss"
                onClick={() => dismissUpload(upload.id)}
                aria-label={`${t('removeUpload')} — ${upload.name}`}
                title={t('removeUpload')}
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}

      <p className="upload-local-note">{t('localNotice')}</p>

      {formFiles !== null && (
        <FileFormDialog initialFiles={formFiles} onClose={() => setFormFiles(null)} />
      )}
    </section>
  );
}
