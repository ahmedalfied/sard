import { Archive, File, Music2, Package, Video } from 'lucide-react';
import type { MediaFile, MediaKind } from '../types';
import { extensionOf } from '../lib/format';

export function KindIcon({ kind, size = 18 }: { kind: MediaKind; size?: number }) {
  const props = { size, 'aria-hidden': true as const };
  if (kind === 'audio') return <Music2 {...props} />;
  if (kind === 'video') return <Video {...props} />;
  if (kind === 'installer') return <Package {...props} />;
  if (kind === 'archive') return <Archive {...props} />;
  return <File {...props} />;
}

export function MediaCover({
  file,
  playing = false,
  className = '',
}: {
  file: MediaFile;
  playing?: boolean;
  className?: string;
}) {
  const extension = extensionOf(file.name);
  return (
    <div className={`media-cover tone-${file.cover}${file.image ? ' has-image' : ''} ${className}`}>
      {file.image && (
        <>
          <img className="cover-image" src={file.image} alt="" />
          <span className="cover-image-shade" aria-hidden="true" />
        </>
      )}
      <span className="cover-orb cover-orb-one" aria-hidden="true" />
      <span className="cover-orb cover-orb-two" aria-hidden="true" />
      <span className="cover-lines" aria-hidden="true" />
      <span className="cover-kind">
        <KindIcon kind={file.kind} size={17} />
      </span>
      <span className="cover-extension">
        {extension ? extension.toUpperCase() : 'FILE'}
      </span>
      {file.kind === 'audio' && (
        <span className={`cover-wave${playing ? ' is-playing' : ''}`} aria-hidden="true">
          {[12, 22, 34, 18, 28, 40, 16, 26, 36, 14].map((height, index) => (
            <i key={index} style={{ height: `${height}px`, animationDelay: `${index * 0.08}s` }} />
          ))}
        </span>
      )}
      {file.kind === 'video' && (
        <span className="cover-play-glyph" aria-hidden="true">
          <span />
        </span>
      )}
      {file.kind === 'installer' && (
        <span className="cover-os">
          {extension === 'apk' ? 'ANDROID' : extension === 'dmg' || extension === 'pkg' ? 'MACOS' : 'WINDOWS'}
        </span>
      )}
      {file.kind === 'archive' && (
        <span className="cover-zip" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
      )}
    </div>
  );
}

export function PlaylistMosaic({
  files,
  image,
  className = '',
}: {
  files: MediaFile[];
  image?: string;
  className?: string;
}) {
  if (image) {
    return (
      <div className={`playlist-mosaic playlist-mosaic-image ${className}`} aria-hidden="true">
        <img src={image} alt="" />
      </div>
    );
  }

  const visible = files.slice(0, 4);
  const placeholders = Math.max(0, 4 - visible.length);
  return (
    <div className={`playlist-mosaic ${className}`} aria-hidden="true">
      {visible.map((file) => (
        <div key={file.id} className={`mosaic-cell tone-${file.cover}`}>
          <KindIcon kind={file.kind} size={14} />
        </div>
      ))}
      {Array.from({ length: placeholders }).map((_, index) => (
        <div key={`empty-${index}`} className="mosaic-cell mosaic-empty">
          <span />
        </div>
      ))}
    </div>
  );
}
