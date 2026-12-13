import { useCallback, useEffect, useRef } from 'react';
import type { Photo } from '../data/gallery';

export function Lightbox({ photos, index, onClose, onIndex }: { photos: Photo[]; index: number; onClose: () => void; onIndex: (i: number) => void }) {
  const p = photos[index];
  const prev = useCallback(() => onIndex((index - 1 + photos.length) % photos.length), [index, photos.length, onIndex]);
  const next = useCallback(() => onIndex((index + 1) % photos.length), [index, photos.length, onIndex]);
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    const ov = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', k);
    return () => {
      document.body.style.overflow = ov;
      window.removeEventListener('keydown', k);
    };
  }, [onClose, prev, next]);

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label="Foto ampliada">
      <div className="lb-top">
        <span>
          {index + 1} / {photos.length}
        </span>
        <button className="close-btn" onClick={onClose} aria-label="Cerrar" autoFocus>
          ×
        </button>
      </div>
      <div
        className="lb-stage"
        onClick={onClose}
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current == null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 50) (dx > 0 ? prev : next)();
          touchX.current = null;
        }}
      >
        <img key={p.src} src={p.src} alt={p.alt} onClick={(e) => e.stopPropagation()} />
      </div>
      <div className="lb-nav">
        <button onClick={prev} aria-label="Foto anterior">
          ←
        </button>
        <button onClick={next} aria-label="Foto siguiente">
          →
        </button>
      </div>
    </div>
  );
}
