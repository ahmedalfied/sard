import {
  FileStack,
  Globe,
  Home,
  ListMusic,
  LogIn,
  LogOut,
  UploadCloud,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatBytes, formatNumber, initials } from '../lib/format';
import { PAGE_PATHS } from '../lib/routes';
import type { MessageKey } from '../i18n';
import type { Page } from '../types';
import { Logo } from './brand';

const navItems: Array<{
  page: Page;
  key: 'navHome' | 'navFiles' | 'navPlaylists' | 'navCatalogue';
  icon: typeof Home;
}> = [
  { page: 'home', key: 'navHome', icon: Home },
  { page: 'files', key: 'navFiles', icon: FileStack },
  { page: 'playlists', key: 'navPlaylists', icon: ListMusic },
  { page: 'catalogue', key: 'navCatalogue', icon: Globe },
];

export default function Sidebar({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const {
    t,
    locale,
    page,
    setPage,
    files,
    playlists,
    session,
    signOut,
    signInWithGoogle,
    showToast,
  } = useApp();
  const isVisitor = session?.provider === 'demo';

  // A visitor who opened a deep link is already inside the app, so the account
  // button starts the Google flow here instead of sending them back to the
  // landing page to find it.
  const handleAccountAction = async () => {
    if (!isVisitor) {
      signOut();
      return;
    }
    const failure = await signInWithGoogle();
    if (!failure) {
      onClose();
      return;
    }
    const messages: Record<string, MessageKey> = {
      'unauthorized-domain': 'authErrorDomain',
      'popup-blocked': 'authErrorPopupBlocked',
      cancelled: 'authErrorCancelled',
      network: 'authErrorNetwork',
      unknown: 'authErrorGeneric',
    };
    showToast(t(messages[failure] ?? 'authErrorGeneric'), 'warning');
  };
  const totalSize = files.reduce((total, file) => total + file.size, 0);
  const storagePercent = Math.min(100, (totalSize / (2 * 1024 * 1024 * 1024)) * 100);
  const displayName = session?.provider === 'demo' ? t('demoAccountLabel') : session?.name ?? '';
  const role =
    session?.provider === 'demo'
      ? t('demoMode')
      : session?.provider === 'local'
        ? t('account')
        : session?.provider
          ? session.provider.charAt(0).toUpperCase() + session.provider.slice(1)
          : '';

  const go = (next: Page) => {
    setPage(next);
    onClose();
  };

  return (
    <>
      <div
        className={`sidebar-overlay${open ? ' is-open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar${open ? ' is-open' : ''}`} aria-label={t('mainNavigation')}>
        <div className="sidebar-top">
          <button
            type="button"
            className="sidebar-logo-button"
            onClick={() => go('home')}
          >
            <Logo />
            <span className="sr-only">{t('brandAria')}</span>
          </button>
          <button
            type="button"
            className="sidebar-close-mobile icon-button"
            onClick={onClose}
            aria-label={t('closeMenu')}
          >
            <X size={19} aria-hidden="true" />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label={t('mainNavigation')}>
          <span className="sidebar-label">{t('menu')}</span>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = page === item.page;
            return (
              <a
                key={item.page}
                href={PAGE_PATHS[item.page]}
                className={`sidebar-link${active ? ' is-active' : ''}`}
                onClick={(event) => {
                  event.preventDefault();
                  go(item.page);
                }}
                aria-current={active ? 'page' : undefined}
              >
                <span className="sidebar-link-icon">
                  <Icon size={18} aria-hidden="true" />
                </span>
                <span>{t(item.key)}</span>
                {item.page === 'files' && <span className="sidebar-badge">{formatNumber(files.length, locale)}</span>}
                {item.page === 'playlists' && (
                  <span className="sidebar-badge">{formatNumber(playlists.length, locale)}</span>
                )}
              </a>
            );
          })}
          <button
            type="button"
            className="sidebar-link"
            onClick={() => {
              document.getElementById('global-upload-input')?.click();
              onClose();
            }}
          >
            <span className="sidebar-link-icon">
              <UploadCloud size={18} aria-hidden="true" />
            </span>
            <span>{t('navUpload')}</span>
          </button>
        </nav>

        <div className="sidebar-storage">
          <div className="sidebar-storage-head">
            <span>{t('statStorage')}</span>
            <strong>{formatBytes(totalSize, locale, t)}</strong>
          </div>
          <div
            className="sidebar-storage-bar"
            role="progressbar"
            aria-label={t('statStorage')}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(storagePercent)}
          >
            <span style={{ width: `${Math.max(3, storagePercent)}%` }} />
          </div>
          <small>{t('storageLimit')}</small>
        </div>

        <div className="sidebar-spacer" />

        <div className="sidebar-account">
          <span className="sidebar-avatar" aria-hidden="true">
            {initials(displayName)}
          </span>
          <span className="sidebar-account-copy">
            <strong>{displayName}</strong>
            <small>{role}</small>
          </span>
          <button
            type="button"
            className="sidebar-logout icon-button"
            onClick={handleAccountAction}
            aria-label={isVisitor ? t('landingSignIn') : t('signOut')}
            title={isVisitor ? t('landingSignIn') : t('signOut')}
          >
            {isVisitor ? (
              <LogIn size={17} aria-hidden="true" />
            ) : (
              <LogOut size={17} aria-hidden="true" />
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
