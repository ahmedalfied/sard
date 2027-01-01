import { Download, SkipBack, SkipForward } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { contentTitle } from '../lib/format';
import Modal from './Modal';

export default function VideoModal() {
  const {
    t,
    currentFile,
    videoOpen,
    setVideoOpen,
    playNext,
    playPrevious,
    showToast,
    markLinkDead,
    playlists,
    player,
    currentIndex,
    locale,
  } = useApp();

  if (!videoOpen || !currentFile || currentFile.kind !== 'video') return null;

  const sourcePlaylist = playlists.find((playlist) => playlist.id === player.sourcePlaylistId);

  const download = () => {
    const anchor = document.createElement('a');
    anchor.href = currentFile.url;
    anchor.download = currentFile.name;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    showToast(t('downloaded'), 'info');
  };

  return (
    <Modal
      title={contentTitle(currentFile)}
      description={`${t('playingFrom')} ${sourcePlaylist?.name ?? t('fromLibrary')}${
        currentIndex >= 0
          ? ` · ${t('queuePosition', {
              current: new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-US').format(currentIndex + 1),
              total: new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-US').format(player.queueIds.length),
            })}`
          : ''
      }`}
      eyebrow={t('videoPlayer')}
      onClose={() => setVideoOpen(false)}
      size="video"
      className="video-modal"
      footer={
        <>
          <span className="video-auto-next">
            <i aria-hidden="true" />
            {t('autoNext')}
          </span>
          <button type="button" className="button button-ghost" onClick={playPrevious}>
            <SkipBack size={16} fill="currentColor" aria-hidden="true" />
            {t('previous')}
          </button>
          <button type="button" className="button button-ghost" onClick={playNext}>
            {t('next')}
            <SkipForward size={16} fill="currentColor" aria-hidden="true" />
          </button>
          <button type="button" className="button button-secondary" onClick={download}>
            <Download size={16} aria-hidden="true" />
            {t('download')}
          </button>
        </>
      }
    >
      <div className="video-stage">
        <video
          key={currentFile.id}
          src={currentFile.url}
          controls
          autoPlay
          playsInline
          onEnded={playNext}
          onError={() => {
            markLinkDead(currentFile.id);
            showToast(t('linkDeadToast'), 'warning');
          }}
          aria-label={contentTitle(currentFile)}
        />
      </div>
      <p className="video-hint">{t('videoHint')}</p>
    </Modal>
  );
}
