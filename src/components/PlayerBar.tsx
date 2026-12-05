import type { CSSProperties } from 'react';
import {
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { contentTitle, formatClock, formatNumber } from '../lib/format';
import { MediaCover } from './visuals';

export default function PlayerBar() {
  const {
    t,
    locale,
    currentFile,
    currentIndex,
    player,
    playlists,
    isPlaying,
    togglePlayback,
    playNext,
    playPrevious,
    closePlayer,
    progress,
    seek,
    volume,
    setVolume,
    muted,
    toggleMute,
  } = useApp();

  if (!currentFile || currentFile.kind !== 'audio') return null;

  const duration = progress.duration || currentFile.duration || 0;
  const current = Math.min(progress.current, duration || 0);
  const percent = duration > 0 ? (current / duration) * 100 : 0;
  const sourcePlaylist = playlists.find((playlist) => playlist.id === player.sourcePlaylistId);
  const sourceLabel = sourcePlaylist?.name ?? t('fromLibrary');
  const total = player.queueIds.length;
  const volumePercent = (muted ? 0 : volume) * 100;

  return (
    <section className="player-bar" aria-label={t('nowPlaying')}>
      <div className="player-identity">
        <MediaCover file={currentFile} playing={isPlaying} className="player-cover" />
        <div className="player-copy">
          <span className="player-eyebrow">
            <i className={isPlaying ? 'is-live' : ''} aria-hidden="true" />
            {t('nowPlaying')}
          </span>
          <strong className="player-title" title={contentTitle(currentFile)}>
            {contentTitle(currentFile)}
          </strong>
          <span className="player-source">
            {t('playingFrom')} {sourceLabel}
            {total > 0 && currentIndex >= 0
              ? ` · ${t('queuePosition', {
                  current: formatNumber(currentIndex + 1, locale),
                  total: formatNumber(total, locale),
                })}`
              : ''}
          </span>
        </div>
      </div>

      <div className="player-center">
        <div className="player-controls">
          <button
            type="button"
            className="player-icon-button"
            onClick={playPrevious}
            aria-label={t('previousTrack')}
            title={t('previousTrack')}
          >
            <SkipBack size={18} fill="currentColor" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="player-play-button"
            onClick={togglePlayback}
            aria-label={isPlaying ? t('pausePlayback') : t('startPlayback')}
            title={isPlaying ? t('pause') : t('play')}
          >
            {isPlaying ? (
              <Pause size={19} fill="currentColor" aria-hidden="true" />
            ) : (
              <Play size={19} fill="currentColor" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            className="player-icon-button"
            onClick={playNext}
            aria-label={t('nextTrack')}
            title={t('nextTrack')}
          >
            <SkipForward size={18} fill="currentColor" aria-hidden="true" />
          </button>
        </div>
        <div className="player-seek-row">
          <span className="player-time" aria-hidden="true">
            {formatClock(current)}
          </span>
          <input
            type="range"
            className="seek-slider"
            min={0}
            max={duration || 0.1}
            step={0.1}
            value={current}
            onChange={(event) => seek(Number(event.target.value))}
            aria-label={t('seek')}
            aria-valuetext={`${formatClock(current)} ${t('of')} ${formatClock(duration)}`}
            style={{ '--range-progress': `${percent}%` } as CSSProperties}
          />
          <span className="player-time" aria-hidden="true">
            {formatClock(duration)}
          </span>
        </div>
      </div>

      <div className="player-extras">
        <div className="volume-control">
          <button
            type="button"
            className="player-icon-button"
            onClick={toggleMute}
            aria-label={muted ? t('unmute') : t('mute')}
            title={muted ? t('unmute') : t('mute')}
          >
            {muted || volume === 0 ? (
              <VolumeX size={18} aria-hidden="true" />
            ) : (
              <Volume2 size={18} aria-hidden="true" />
            )}
          </button>
          <input
            type="range"
            className="volume-slider"
            min={0}
            max={1}
            step={0.01}
            value={muted ? 0 : volume}
            onChange={(event) => setVolume(Number(event.target.value))}
            aria-label={t('volume')}
            aria-valuetext={`${formatNumber(Math.round(volumePercent), locale)}%`}
            style={{ '--range-progress': `${volumePercent}%` } as CSSProperties}
          />
        </div>
        <button
          type="button"
          className="player-icon-button player-close"
          onClick={closePlayer}
          aria-label={t('closePlayer')}
          title={t('closePlayer')}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
