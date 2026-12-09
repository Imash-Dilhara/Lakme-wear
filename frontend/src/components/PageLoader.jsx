import { useEffect, useState } from 'react';
import './PageLoader.css';

export function PageLoader({ subtitle = 'Luxury Fashion' }) {
  const [phase, setPhase] = useState('visible'); // 'visible' | 'hiding' | 'gone'

  useEffect(() => {
    let hideTimer;
    let removeTimer;

    const finishLoading = () => {
      hideTimer = setTimeout(() => {
        setPhase('hiding');
        removeTimer = setTimeout(() => {
          setPhase('gone');
        }, 560);
      }, 850);
    };

    if (document.readyState === 'complete') {
      finishLoading();
    } else {
      window.addEventListener('load', finishLoading, { once: true });
      // Fallback in case load takes unusually long
      hideTimer = setTimeout(() => {
        setPhase('hiding');
        removeTimer = setTimeout(() => setPhase('gone'), 560);
      }, 2200);
    }

    return () => {
      window.removeEventListener('load', finishLoading);
      clearTimeout(hideTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  if (phase === 'gone') return null;

  return (
    <div
      className={`lakme-preloader ${phase === 'hiding' ? 'lakme-preloader--hiding' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Loading LAKME"
    >
      <div className="lakme-preloader__inner">
        <div className="lakme-preloader__emblem" aria-hidden="true">
          <span className="lakme-preloader__ring" />
          <span className="lakme-preloader__ring-inner" />
          <span className="lakme-preloader__monogram">L</span>
        </div>

        <div className="lakme-preloader__brand">
          <span className="lakme-preloader__title">LAKME</span>
          <span className="lakme-preloader__sub">{subtitle}</span>
        </div>

        <div className="lakme-preloader__bar" aria-hidden="true">
          <span className="lakme-preloader__bar-fill" />
        </div>
      </div>
    </div>
  );
}

export function SectionLoader({ text = 'Loading collection...', cards = 0 }) {
  if (cards > 0) {
    return (
      <div className="lakme-skeleton-grid" role="status" aria-label={text}>
        {Array.from({ length: cards }).map((_, idx) => (
          <div key={idx} className="lakme-skeleton-card">
            <div className="lakme-skeleton-media" />
            <div className="lakme-skeleton-body">
              <span className="lakme-skeleton-line lakme-skeleton-line--short" />
              <span className="lakme-skeleton-line lakme-skeleton-line--medium" />
              <span className="lakme-skeleton-line lakme-skeleton-line--price" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="lakme-section-loader" role="status" aria-live="polite">
      <span className="lakme-spinner" aria-hidden="true" />
      <p className="lakme-section-loader__text">{text}</p>
    </div>
  );
}
