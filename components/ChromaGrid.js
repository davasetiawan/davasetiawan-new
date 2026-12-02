'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Award, Building2, Calendar, ExternalLink } from 'lucide-react';

const THEMES = {
  dark: {
    '--chroma-frame': 'rgba(14, 18, 15, 0.72)',
    '--chroma-frame-edge': 'rgba(181, 255, 109, 0.14)',
    '--chroma-frame-highlight': 'rgba(255, 255, 255, 0.06)',
    '--chroma-frame-shadow': '0 22px 44px -20px rgba(0, 0, 0, 0.85), 0 6px 16px -8px rgba(0, 0, 0, 0.55)',
    '--chroma-tile': 'linear-gradient(180deg, #121714 0%, #090c0a 100%)',
    '--chroma-tile-edge': 'rgba(255, 255, 255, 0.08)',
    '--chroma-tile-highlight': 'rgba(255, 255, 255, 0.09)',
    '--chroma-tile-shadow': '0 10px 26px -10px rgba(0, 0, 0, 0.8)',
    '--chroma-media-edge': 'rgba(255, 255, 255, 0.08)',
    '--chroma-well': 'rgba(255, 255, 255, 0.04)',
    '--chroma-ink': '#fafafa',
    '--chroma-muted': '#9d9da8',
    '--chroma-hover': 'brightness(1.08)',
    '--chroma-press': 'brightness(0.92)'
  },
  light: {
    '--chroma-frame': 'rgba(242, 242, 238, 0.82)',
    '--chroma-frame-edge': 'rgba(21, 128, 61, 0.14)',
    '--chroma-frame-highlight': 'rgba(255, 255, 255, 0.95)',
    '--chroma-frame-shadow': '0 22px 44px -22px rgba(24, 24, 27, 0.25), 0 6px 16px -10px rgba(24, 24, 27, 0.14)',
    '--chroma-tile': 'linear-gradient(180deg, #ffffff 0%, #f6f7f5 100%)',
    '--chroma-tile-edge': 'rgba(0, 0, 0, 0.09)',
    '--chroma-tile-highlight': 'rgba(255, 255, 255, 1)',
    '--chroma-tile-shadow': '0 8px 20px -10px rgba(24, 24, 27, 0.2)',
    '--chroma-media-edge': 'rgba(0, 0, 0, 0.07)',
    '--chroma-well': 'rgba(0, 0, 0, 0.04)',
    '--chroma-ink': '#141416',
    '--chroma-muted': '#56565e',
    '--chroma-hover': 'brightness(0.98)',
    '--chroma-press': 'brightness(0.94)'
  }
};

const DEFAULT_ITEMS = [
  {
    image: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&q=80&auto=format&fit=crop',
    title: 'Certified Developer',
    subtitle: 'Dicoding Indonesia · 2025',
    accent: '#b5ff6d'
  },
  {
    image: 'https://images.unsplash.com/photo-1511300636408-a63a89df3482?w=800&q=80&auto=format&fit=crop',
    title: 'Full-Stack Engineering',
    subtitle: 'Google Solution Challenge · 2024',
    accent: '#71c4ff'
  }
];

const SPOT_MASK =
  'radial-gradient(circle var(--chroma-r) at calc(var(--chroma-x, -9999px) - var(--chroma-ox, 0px)) calc(var(--chroma-y, -9999px) - var(--chroma-oy, 0px)), var(--chroma-stops))';
const GRID_COLUMNS =
  'repeat(auto-fill, minmax(min(100%, max(var(--chroma-min), calc((100% - (var(--chroma-cols) - 1) * var(--chroma-gap)) / var(--chroma-cols)))), 1fr))';
const WASH = 'radial-gradient(130% 70% at 50% 100%, var(--chroma-accent), transparent 72%)';
const TILE_RIM = 'inset 0 0 0 1px var(--chroma-tile-edge), inset 0 1px 0 var(--chroma-tile-highlight)';
const GLOW_RIM = 'inset 0 0 0 1px var(--chroma-accent), inset 0 0 18px -6px var(--chroma-accent)';
const FRAME_RIM = 'inset 0 0 0 1px var(--chroma-frame-edge), inset 0 1px 0 var(--chroma-frame-highlight)';
const IMAGE_CLASS = 'absolute inset-0 block h-full w-full select-none object-cover [-webkit-user-drag:none]';
const CARD_CLASS =
  'group relative box-border flex min-w-0 cursor-pointer flex-col gap-3 overflow-hidden p-3 text-left no-underline [isolation:isolate] transition-[filter,transform] duration-[250ms] ease-[ease] hover:[filter:var(--chroma-hover)]';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const falloffStops = softness => {
  const core = clamp(1 - softness, 0, 0.95);
  const stops = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const u = clamp((t - core) / Math.max(0.0001, 1 - core), 0, 1);
    const alpha = 1 - u * u * u * (u * (u * 6 - 15) + 10);
    stops.push(`rgba(0, 0, 0, ${alpha.toFixed(3)}) ${(t * 100).toFixed(1)}%`);
  }
  return stops.join(', ');
};

export const ChromaGrid = ({
  items,
  columns = 3,
  minCardWidth = 300,
  gap = 20,
  radius = 340,
  softness = 0.6,
  damping = 0.45,
  fadeOut = 0.6,
  grayscale = 0.85,
  dim = 0.16,
  glow = 0.5,
  borderGlow = 1,
  reveal = 'spotlight',
  aspectRatio = '16 / 11',
  cardRadius = 20,
  showInfo = true,
  frame = false,
  theme,
  onCardClick,
  className = ''
}) => {
  const rootRef = useRef(null);
  const settingsRef = useRef(null);
  const placeRef = useRef(null);

  const [activeTheme, setActiveTheme] = useState(theme || 'dark');
  const [isTouch, setIsTouch] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.('(hover: none), (pointer: coarse)');
    if (!mq) return;
    const update = () => setIsTouch(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  useEffect(() => {
    if (theme) {
      setActiveTheme(theme);
      return;
    }
    const syncTheme = () => {
      setActiveTheme(document.documentElement.classList.contains('light') ? 'light' : 'dark');
    };
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, [theme]);

  const data = items?.length ? items : DEFAULT_ITEMS;
  settingsRef.current = { damping, fadeOut, spotlight: reveal !== 'card' };

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const state = { x: 0, y: 0, tx: 0, ty: 0, power: 0, target: 0, primed: false };
    let raf = 0;
    let last = 0;

    const place = () => {
      const box = root.getBoundingClientRect();
      root.querySelectorAll('[data-chroma-area]').forEach(node => {
        const rect = node.getBoundingClientRect();
        node.style.setProperty('--chroma-ox', `${rect.left - box.left}px`);
        node.style.setProperty('--chroma-oy', `${rect.top - box.top}px`);
      });
    };
    placeRef.current = place;

    const frameLoop = now => {
      raf = 0;
      const s = settingsRef.current;
      if (!s) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      const follow = reduce ? 1 : 1 - Math.exp(-dt / Math.max(0.01, s.damping * 0.32));
      state.x += (state.tx - state.x) * follow;
      state.y += (state.ty - state.y) * follow;
      const span = state.target > state.power ? 0.1 : Math.max(0.02, s.fadeOut * 0.35);
      state.power += (state.target - state.power) * (reduce ? 1 : 1 - Math.exp(-dt / span));
      root.style.setProperty('--chroma-x', `${state.x.toFixed(2)}px`);
      root.style.setProperty('--chroma-y', `${state.y.toFixed(2)}px`);
      root.style.setProperty('--chroma-power', state.power.toFixed(4));
      const settled =
        Math.abs(state.tx - state.x) < 0.1 &&
        Math.abs(state.ty - state.y) < 0.1 &&
        Math.abs(state.target - state.power) < 0.002;
      if (settled) {
        state.power = state.target;
        root.style.setProperty('--chroma-power', state.power.toFixed(4));
        last = 0;
      } else {
        raf = requestAnimationFrame(frameLoop);
      }
    };

    const wake = () => {
      if (!raf) raf = requestAnimationFrame(frameLoop);
    };

    const onMove = event => {
      if (!settingsRef.current?.spotlight) return;
      const box = root.getBoundingClientRect();
      state.tx = event.clientX - box.left;
      state.ty = event.clientY - box.top;
      if (!state.primed || state.power < 0.02) {
        state.x = state.tx;
        state.y = state.ty;
        state.primed = true;
      }
      state.target = 1;
      wake();
    };

    const onLeave = () => {
      state.target = 0;
      wake();
    };

    const resizeObserver = new ResizeObserver(place);
    resizeObserver.observe(root);
    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerdown', onMove);
    root.addEventListener('pointerleave', onLeave);
    root.addEventListener('pointercancel', onLeave);
    place();

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerdown', onMove);
      root.removeEventListener('pointerleave', onLeave);
      root.removeEventListener('pointercancel', onLeave);
      placeRef.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    placeRef.current?.();
  });

  const effectiveGrayscale = isTouch ? 0 : clamp(grayscale, 0, 1);
  const effectiveDim = isTouch ? 0 : clamp(dim, 0, 0.9);
  const spotlight = !isTouch && reveal !== 'card';
  const rootStyle = {
    ...(THEMES[activeTheme] ?? THEMES.dark),
    '--chroma-cols': Math.max(1, Math.round(columns)),
    '--chroma-min': `${Math.max(80, minCardWidth)}px`,
    '--chroma-gap': `${Math.max(0, gap)}px`,
    '--chroma-r': `${Math.max(20, radius)}px`,
    '--chroma-stops': falloffStops(clamp(softness, 0, 1)),
    '--chroma-gray': effectiveGrayscale,
    '--chroma-dim': effectiveDim,
    '--chroma-glow': clamp(glow, 0, 1),
    '--chroma-border': clamp(borderGlow, 0, 1),
    '--chroma-fade': `${Math.max(0, fadeOut)}s`,
    '--chroma-ratio': aspectRatio,
    '--chroma-radius': `${Math.max(0, cardRadius)}px`,
    ...(frame
      ? {
          padding: 12,
          borderRadius: 'calc(var(--chroma-radius) + 12px)',
          background: 'var(--chroma-frame)',
          boxShadow: 'var(--chroma-frame-shadow)',
          WebkitBackdropFilter: 'blur(20px) saturate(1.6)',
          backdropFilter: 'blur(20px) saturate(1.6)'
        }
      : {})
  };
  const washStyle = spotlight
    ? {
        background: WASH,
        opacity: 'calc(var(--chroma-glow) * var(--chroma-power, 0) * 0.45)',
        WebkitMaskImage: SPOT_MASK,
        maskImage: SPOT_MASK
      }
    : isTouch
      ? { background: WASH, opacity: 'calc(var(--chroma-glow) * 0.22)' }
      : { background: WASH };
  const colorStyle = spotlight
    ? { opacity: 'var(--chroma-power, 0)', WebkitMaskImage: SPOT_MASK, maskImage: SPOT_MASK }
    : isTouch
      ? { opacity: 1 }
      : {};
  const glowStyle = spotlight
    ? {
        boxShadow: GLOW_RIM,
        opacity: 'calc(var(--chroma-border) * var(--chroma-power, 0))',
        WebkitMaskImage: SPOT_MASK,
        maskImage: SPOT_MASK
      }
    : isTouch
      ? { boxShadow: GLOW_RIM, opacity: 'calc(var(--chroma-border) * 0.45)' }
      : { boxShadow: GLOW_RIM };
  const fadeClass = 'opacity-0 transition-opacity duration-[var(--chroma-fade)] ease-[ease] group-hover:duration-300';

  return (
    <div
      ref={rootRef}
      className={`relative box-border w-full [-webkit-tap-highlight-color:transparent] ${className}`.trim()}
      style={rootStyle}
    >
      <div className="grid" style={{ gap: 'var(--chroma-gap)', gridTemplateColumns: GRID_COLUMNS }}>
        {data.map((item, index) => {
          const accent = item.accent ?? item.borderColor ?? '#b5ff6d';
          const key = `${item.id ?? item.title}-${index}`;
          const verifyLink = item.link && item.link !== '#' ? item.link : null;
          const cardStyle = {
            '--chroma-accent': accent,
            borderRadius: 'var(--chroma-radius)',
            background: 'var(--chroma-tile)',
            boxShadow: 'var(--chroma-tile-shadow)',
            color: 'var(--chroma-ink)'
          };

          const handleActivate = () => {
            if (onCardClick) {
              onCardClick(item, index);
            } else if (verifyLink) {
              window.open(verifyLink, '_blank', 'noopener,noreferrer');
            }
          };

          const handleKeyDown = e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleActivate();
            }
          };

          return (
            <article
              key={key}
              data-chroma-area=""
              role="button"
              tabIndex={0}
              onClick={handleActivate}
              onKeyDown={handleKeyDown}
              className={`${CARD_CLASS} active:[filter:var(--chroma-press)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:[outline-color:var(--chroma-ink)]`}
              style={cardStyle}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 z-0 ${spotlight || isTouch ? '' : `${fadeClass} group-hover:opacity-[calc(var(--chroma-glow)*0.45)]`}`}
                style={washStyle}
              />

              {/* Certificate Media */}
              <div
                data-chroma-area=""
                className="relative z-[1] overflow-hidden"
                style={{
                  aspectRatio: 'var(--chroma-ratio)',
                  borderRadius: 'max(0px, calc(var(--chroma-radius) - 8px))',
                  background: 'var(--chroma-well)'
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className={IMAGE_CLASS}
                  style={{ filter: 'grayscale(var(--chroma-gray)) brightness(calc(1 - var(--chroma-dim)))' }}
                  src={item.image}
                  alt={item.alt ?? item.title ?? ''}
                  loading="lazy"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className={`${IMAGE_CLASS} ${spotlight || isTouch ? '' : `${fadeClass} group-hover:opacity-100`}`}
                  style={colorStyle}
                  src={item.image}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[inherit]"
                  style={{ boxShadow: 'inset 0 0 0 1px var(--chroma-media-edge)' }}
                />
              </div>

              {/* Certificate Info */}
              {showInfo && (item.title || item.issuer || item.date || item.subtitle) && (
                <div className="relative z-[1] flex min-w-0 flex-1 flex-col justify-between gap-2.5 px-1 pt-0.5 pb-1">
                  <div className="flex items-start justify-between gap-2.5">
                    <h3 className="line-clamp-2 text-[15px] leading-snug font-semibold tracking-[-0.01em] text-[var(--chroma-ink)] sm:text-base">
                      {item.title}
                    </h3>
                    <span
                      className="mt-0.5 grid h-7 w-7 flex-none place-items-center rounded-full"
                      style={{ background: 'var(--chroma-well)', color: accent }}
                      aria-hidden="true"
                    >
                      <Award size={14} />
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5">
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-xs" style={{ color: 'var(--chroma-muted)' }}>
                      {item.issuer && (
                        <span className="inline-flex min-w-0 items-center gap-1 truncate">
                          <Building2 size={12} className="flex-none opacity-75" />
                          <span className="truncate">{item.issuer}</span>
                        </span>
                      )}
                      {item.date && (
                        <span className="inline-flex flex-none items-center gap-1">
                          <Calendar size={12} className="flex-none opacity-75" />
                          <span>{item.date}</span>
                        </span>
                      )}
                      {!item.issuer && !item.date && item.subtitle && (
                        <span className="truncate">{item.subtitle}</span>
                      )}
                    </div>

                    {verifyLink ? (
                      <a
                        href={verifyLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={e => e.stopPropagation()}
                        title="Lihat Kredensial Resmi"
                        className="inline-flex flex-none items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--foreground)] transition-colors hover:border-[var(--highlight)] hover:text-[var(--highlight)]"
                      >
                        <span>Verifikasi</span>
                        <ExternalLink size={10} />
                      </a>
                    ) : (
                      <span
                        className="flex-none text-[11px] font-medium opacity-75 transition-opacity group-hover:opacity-100"
                        style={{ color: accent }}
                      >
                        Detail →
                      </span>
                    )}
                  </div>
                </div>
              )}

              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[2] rounded-[inherit]"
                style={{ boxShadow: TILE_RIM }}
              />
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 z-[2] rounded-[inherit] ${spotlight || isTouch ? '' : `${fadeClass} group-hover:opacity-[var(--chroma-border)]`}`}
                style={glowStyle}
              />
            </article>
          );
        })}
      </div>
      {frame && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit]"
          style={{ boxShadow: FRAME_RIM }}
        />
      )}
    </div>
  );
};

export default ChromaGrid;
