import { useEffect, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import WelcomeBar from './WelcomeBar';
import StatusStrip from './StatusStrip';
import Overview from './Overview';
import FilesPage from './FilesPage';
import PlaylistsPage from './PlaylistsPage';
import CataloguePage from './CataloguePage';
import FileFormDialog from './FileFormDialog';
import PlayerBar from './PlayerBar';
import VideoModal from './VideoModal';

export default function AppShell() {
  const { t, page, playlists, session, setPage } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState(playlists[0]?.id ?? '');
  const [playlistCreateRequested, setPlaylistCreateRequested] = useState(false);
  const [demoBannerOpen, setDemoBannerOpen] = useState(true);
  const [globalFiles, setGlobalFiles] = useState<File[] | null>(null);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const editing =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;
      if (event.key === '/' && !editing && !event.metaKey && !event.ctrlKey && !event.altKey) {
        const search = document.getElementById('global-search') as HTMLInputElement | null;
        if (search) {
          event.preventDefault();
          search.focus();
        }
      }
    };
    document.addEventListener('keydown', handleShortcut);
    return () => document.removeEventListener('keydown', handleShortcut);
  }, []);

  return (
    <div className="app-shell">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="app-frame">
        <WelcomeBar />
        <StatusStrip />
        <Topbar onMenu={() => setSidebarOpen(true)} />
        {session?.provider === 'demo' && demoBannerOpen && (
          <div className="demo-banner">
            <span>
              <Sparkles size={15} aria-hidden="true" />
              {t('demoBanner')}
            </span>
            <button
              type="button"
              className="icon-button"
              onClick={() => setDemoBannerOpen(false)}
              aria-label={t('dismiss')}
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        )}
        <main id="main-content" className="app-main" tabIndex={-1}>
          <div className="container app-container">
            {page === 'home' && (
              <Overview
                onOpenPlaylist={setSelectedPlaylistId}
                onCreatePlaylist={() => {
                  setPlaylistCreateRequested(true);
                  setPage('playlists');
                }}
              />
            )}
            {page === 'files' && <FilesPage />}
            {page === 'catalogue' && <CataloguePage />}
            {page === 'playlists' && (
              <PlaylistsPage
                selectedId={selectedPlaylistId}
                onSelect={setSelectedPlaylistId}
                createRequested={playlistCreateRequested}
                onCreateRequestHandled={() => setPlaylistCreateRequested(false)}
              />
            )}
          </div>
        </main>
      </div>

      <input
        type="file"
        id="global-upload-input"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-label={t('browseFiles')}
        onChange={(event) => {
          if (event.target.files && event.target.files.length > 0) {
            setGlobalFiles(Array.from(event.target.files));
          }
          event.target.value = '';
        }}
      />

      {globalFiles !== null && (
        <FileFormDialog initialFiles={globalFiles} onClose={() => setGlobalFiles(null)} />
      )}

      <PlayerBar />
      <VideoModal />
    </div>
  );
}
