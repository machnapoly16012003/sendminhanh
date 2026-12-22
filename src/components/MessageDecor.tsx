import type { CSSProperties } from 'react';
import type { BouquetTheme } from '../scene/themes';

interface MessageDecorProps {
  theme: BouquetTheme;
}

function SparkleStar({
  className,
  size = 18,
  color = '#ffe7f3',
  style,
}: {
  className?: string;
  size?: number;
  color?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      style={style}
      aria-hidden="true"
    >
      <path
        d="M12 1.5C12.7 7.6 16.4 11.3 22.5 12C16.4 12.7 12.7 16.4 12 22.5C11.3 16.4 7.6 12.7 1.5 12C7.6 11.3 11.3 7.6 12 1.5Z"
        fill={color}
      />
    </svg>
  );
}

function MiniHeart({
  className,
  size = 14,
  color = '#ff8cc6',
  style,
}: {
  className?: string;
  size?: number;
  color?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color}
      className={className}
      style={style}
      aria-hidden="true"
    >
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  );
}

export function MessageDecor({ theme }: MessageDecorProps) {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-col items-center pt-3.5 sm:pt-5 px-4 text-center">
      {/* Subtle luminous radial glow floating behind the headline */}
      <div
        className="animate-glow-pulse absolute top-[54%] left-1/2 -z-10 h-32 w-[min(92vw,720px)] rounded-full blur-3xl"
        style={{
          background: `radial-gradient(ellipse at center, ${theme.textGlow} 0%, rgba(255,200,235,0.16) 45%, transparent 75%)`,
        }}
      />

      {/* Tiny cute badge pill */}
      <div
        className="animate-fade-in-up mb-1.5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.06] px-3.5 py-1 text-[11px] sm:text-xs font-semibold tracking-wide backdrop-blur-md"
        style={{
          color: theme.subtitleColor,
          boxShadow: `0 0 24px -6px ${theme.textGlow}`,
        }}
      >
        <SparkleStar size={11} color={theme.accentHex} />
        <span>Gửi đến MinhAnh iuuoiiii</span>
        <SparkleStar size={11} color={theme.accentHex} />
      </div>

      {/* Hero decorated message */}
      <div className="relative animate-gentle-float">
        {/* Decorative twinkling sparkles surrounding the text */}
        <SparkleStar
          size={24}
          color="#fff4fa"
          className="animate-twinkle absolute -left-5 sm:-left-9 -top-2 sm:-top-1 drop-shadow-[0_0_8px_rgba(255,220,245,0.9)]"
          style={{ '--twinkle-dur': '2.6s', '--twinkle-delay': '0.1s' } as CSSProperties}
        />
        <SparkleStar
          size={15}
          color={theme.accentHex}
          className="animate-twinkle absolute -left-2 sm:-left-4 bottom-1 drop-shadow-[0_0_6px_rgba(255,150,210,0.85)]"
          style={{ '--twinkle-dur': '3.2s', '--twinkle-delay': '0.9s' } as CSSProperties}
        />
        <SparkleStar
          size={26}
          color="#fff7d6"
          className="animate-twinkle absolute -right-5 sm:-right-10 -top-1 sm:top-0 drop-shadow-[0_0_8px_rgba(255,235,175,0.9)]"
          style={{ '--twinkle-dur': '2.9s', '--twinkle-delay': '0.5s' } as CSSProperties}
        />
        <MiniHeart
          size={15}
          color={theme.accentHex}
          className="animate-drift-up absolute -right-1 sm:-right-3 bottom-3 opacity-80 drop-shadow-[0_0_8px_rgba(255,120,185,0.9)]"
          style={{ '--drift-dur': '4.6s', '--drift-delay': '0.4s', '--drift-x': '16px' } as CSSProperties}
        />
        <MiniHeart
          size={12}
          color="#ffe08c"
          className="animate-drift-up absolute left-4 top-0 opacity-75 drop-shadow-[0_0_8px_rgba(255,220,130,0.9)]"
          style={{ '--drift-dur': '5.4s', '--drift-delay': '1.6s', '--drift-x': '-14px' } as CSSProperties}
        />

        {/* Dual-layer headline: crisp glow underlay + animated shimmer text */}
        <h1 className="relative select-none font-script font-bold leading-[1.12] tracking-wide px-2">
          {/* Ambient neon halo layer */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 px-2 blur-[14px] opacity-80"
            style={{
              fontSize: 'clamp(2.35rem, 6.2vw, 4.95rem)',
              color: theme.accentHex,
            }}
          >
            Minh Anh dui lên nha !!!
          </span>

          {/* Razor-sharp luminous foreground gradient text */}
          <span
            className="hero-shimmer-text relative block"
            style={{
              fontSize: 'clamp(2.35rem, 6.2vw, 4.95rem)',
              backgroundImage: theme.textGradient,
              filter: `drop-shadow(0 2px 12px ${theme.textGlow}) drop-shadow(0 0 28px rgba(255,255,255,0.18))`,
            }}
          >
            Minh Anh dui lên nha !!!
          </span>
        </h1>
      </div>

      {/* Ornamental divider + soft encouraging subtitle */}
      <div className="mt-1 flex items-center gap-2.5 opacity-90">
        <span
          className="h-[1px] w-10 sm:w-20 rounded-full"
          style={{
            background: `linear-gradient(90deg, transparent, ${theme.accentHex})`,
          }}
        />
        <MiniHeart size={11} color={theme.accentHex} className="opacity-95" />
        <span
          className="h-[1px] w-10 sm:w-20 rounded-full"
          style={{
            background: `linear-gradient(90deg, ${theme.accentHex}, transparent)`,
          }}
        />
      </div>

      <p
        className="mt-1 text-[10px] sm:text-[11px] font-medium tracking-wider opacity-75 drop-shadow-[0_1px_10px_rgba(0,0,0,0.85)]"
        style={{ color: theme.subtitleColor }}
      >
        Đạt ở đây với Minh Anh
      </p>
    </header>
  );
}
