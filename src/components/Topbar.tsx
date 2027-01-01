import { useRef, type FormEvent } from 'react';
import {
  Bell,
  Globe,
  Menu,
  Search,
  UploadCloud,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { contentTitle, formatDateTime } from '../lib/format';
import { KindIcon } from './visuals';

export default function Topbar({ onMenu }: { onMenu: () => void }) {
  const {
    t,
    locale,
    setLocale,
    page,
    setPage,
    search,
    setSearch,
    files,
    uploads,
  } = useApp();
  const notifRef = useRef<HTMLDetailsElement>(null);

  const titles = {
    home: t('navHome'),
    files: t('navFiles'),
    playlists: t('navPlaylists'),
    catalogue: t('navCatalogue'),
  } as const;
  const latest = [...files]
    .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())
    .slice(0, 4);

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    if (search.trim()) setPage('files');
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button type="button" className="icon-button mobile-menu-button" onClick={onMenu} aria-label={t('openMenu')}>
          <Menu size={20} aria-hidden="true" />
        </button>
        <div className="topbar-title">
          <span>{titles[page]}</span>
          <small>{locale === 'ar' ? 'سرد' : 'Sard'}</small>
        </div>
      </div>

      <form className="topbar-search" role="search" onSubmit={submitSearch}>
        <Search size={17} aria-hidden="true" />
        <input
          id="global-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t('searchPlaceholder')}
          aria-label={t('search')}
        />
        <kbd aria-hidden="true">/</kbd>
      </form>

      <div className="topbar-actions">
        <button
          type="button"
          className="topbar-upload-button"
          onClick={() => document.getElementById('global-upload-input')?.click()}
          aria-label={t('navUpload')}
          title={t('navUpload')}
        >
          <UploadCloud size={17} aria-hidden="true" />
          <span>{t('navUpload')}</span>
        </button>

        <button
          type="button"
          className="language-pill topbar-language"
          onClick={() => setLocale(locale === 'ar' ? 'en' : 'ar')}
          aria-label={
            locale === 'ar'
              ? `${t('switchToEnglish')} — EN`
              : `${t('switchToArabic')} — عربي`
          }
          title={locale === 'ar' ? t('switchToEnglish') : t('switchToArabic')}
        >
          <Globe size={16} aria-hidden="true" />
          <span>{locale === 'ar' ? 'EN' : 'عربي'}</span>
        </button>

        <details className="topbar-popover" ref={notifRef}>
          <summary className="topbar-icon-button" aria-label={t('notifications')} title={t('notifications')}>
            <Bell size={18} aria-hidden="true" />
            {(uploads.length > 0 || latest.length > 0) && <i className="notification-dot" aria-hidden="true" />}
          </summary>
          <div className="popover-panel notifications-panel">
            <div className="popover-head">
              <h2>{t('notifications')}</h2>
              {uploads.length > 0 && <span>{t('uploadingLabel')}</span>}
            </div>
            {latest.length === 0 ? (
              <p className="popover-empty">{t('noNotifications')}</p>
            ) : (
              <>
                <ul className="notification-list">
                  {latest.map((file) => (
                    <li key={file.id}>
                      <span className={`notification-kind kind-${file.kind}`}>
                        <KindIcon kind={file.kind} size={14} />
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setPage('files');
                          notifRef.current?.removeAttribute('open');
                        }}
                      >
                        <strong>{contentTitle(file)}</strong>
                        <small>{formatDateTime(file.uploadedAt, locale)}</small>
                      </button>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  className="popover-footer-link"
                  onClick={() => {
                    setPage('files');
                    notifRef.current?.removeAttribute('open');
                  }}
                >
                  {t('viewAll')}
                </button>
              </>
            )}
          </div>
        </details>
      </div>
    </header>
  );
}
