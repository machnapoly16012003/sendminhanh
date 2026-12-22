import { Heart, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { THEME_LIST, type BouquetTheme, type ThemeId } from '../scene/themes';

interface ControlDockProps {
  activeTheme: BouquetTheme;
  autoRotate: boolean;
  showButterflies: boolean;
  onSelectTheme: (id: ThemeId) => void;
  onToggleRotate: () => void;
  onToggleButterflies: () => void;
  onReplayBloom: () => void;
  onSendHearts: () => void;
}

export function ControlDock({
  activeTheme,
  autoRotate,
  showButterflies,
  onSelectTheme,
  onToggleRotate,
  onToggleButterflies,
  onReplayBloom,
  onSendHearts,
}: ControlDockProps) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 flex flex-col items-center gap-2 pb-4 sm:pb-6 px-3 pointer-events-none">
      {/* Subtle interaction hint */}
      <p className="text-[10px] sm:text-[11px] font-medium tracking-wide text-white/55 drop-shadow">
        Kéo để xoay 360° • Cuộn để zoom • Chạm đúp thả tim
      </p>

      {/* Glassmorphic control bar */}
      <nav
        aria-label="Điều khiển bó hoa"
        className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 rounded-full border border-white/15 bg-black/35 px-2.5 sm:px-3.5 py-2 backdrop-blur-xl shadow-[0_12px_40px_rgba(0,0,0,0.45)]"
      >
        <button
          type="button"
          onClick={onSendHearts}
          className="inline-flex items-center gap-1.5 rounded-full px-3 sm:px-3.5 py-1.5 text-xs font-semibold text-white transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer"
          style={{
            background: `linear-gradient(135deg, ${activeTheme.accentHex}, rgba(255,190,120,0.85))`,
            boxShadow: `0 0 18px -4px ${activeTheme.textGlow}`,
          }}
        >
          <Heart className="h-3.5 w-3.5 fill-white" />
          <span>Thả tim</span>
        </button>

        <button
          type="button"
          onClick={onReplayBloom}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-2.5 sm:px-3 py-1.5 text-xs font-medium text-white/90 transition hover:bg-white/[0.14] active:scale-95 cursor-pointer"
          title="Xem lại hiệu ứng hoa nở"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Nở lại</span>
        </button>

        <button
          type="button"
          onClick={onToggleRotate}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-2.5 sm:px-3 py-1.5 text-xs font-medium text-white/90 transition hover:bg-white/[0.14] active:scale-95 cursor-pointer"
          title={autoRotate ? 'Tạm dừng xoay' : 'Tự động xoay'}
        >
          {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">{autoRotate ? 'Dừng xoay' : 'Xoay'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleButterflies}
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 sm:px-3 py-1.5 text-xs font-medium transition active:scale-95 cursor-pointer ${
            showButterflies
              ? 'border-white/25 bg-white/[0.16] text-white'
              : 'border-white/10 bg-white/[0.05] text-white/55 hover:bg-white/[0.1]'
          }`}
          title="Ẩn/hiện bướm bay"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Bướm</span>
        </button>

        {/* Subtle vertical divider */}
        <span className="mx-0.5 h-5 w-[1px] bg-white/15" aria-hidden="true" />

        {/* Theme palette dots */}
        <div className="flex items-center gap-1.5 px-0.5" role="group" aria-label="Tông màu hoa">
          {THEME_LIST.map((t) => {
            const isActive = t.id === activeTheme.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTheme(t.id)}
                title={t.label}
                aria-label={`Chọn tông màu ${t.label}`}
                aria-pressed={isActive}
                className={`h-5 w-5 rounded-full transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'scale-115 ring-2 ring-white/90 ring-offset-1 ring-offset-black/60'
                    : 'opacity-70 hover:opacity-100 hover:scale-105'
                }`}
                style={{ background: t.swatch }}
              />
            );
          })}
        </div>
      </nav>
    </div>
  );
}
