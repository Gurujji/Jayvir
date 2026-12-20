import { Box, ChevronDown, ChevronUp, Eye, EyeOff, Gauge } from 'lucide-react';
import {
  VISUAL_THEMES,
  type SculptureModeId,
  type VisualThemeConfig,
  type VisualThemeId,
} from '../data/profileData';

interface BottomDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  themeId: VisualThemeId;
  theme: VisualThemeConfig;
  onSelectTheme: (id: VisualThemeId) => void;
  sculptureMode: SculptureModeId;
  onSelectSculpture: (id: SculptureModeId) => void;
  speed: number;
  onSpeedChange: (val: number) => void;
  zenMode: boolean;
  onToggleZen: () => void;
}

const SCULPTURE_MODES: Array<{ id: SculptureModeId; label: string }> = [
  { id: 'prism', label: 'Prism' },
  { id: 'liquid', label: 'Liquid' },
  { id: 'knot', label: 'Knot' },
];

export function BottomDock({
  collapsed,
  onToggleCollapse,
  themeId,
  theme,
  onSelectTheme,
  sculptureMode,
  onSelectSculpture,
  speed,
  onSpeedChange,
  zenMode,
  onToggleZen,
}: BottomDockProps) {
  const surfaceStyle: React.CSSProperties = {
    backgroundColor: theme.dockBg,
    borderColor: theme.cardBorder,
    color: theme.textPrimary,
  };

  return (
    <div
      className="fixed bottom-4 left-1/2 z-30 flex flex-col items-center pointer-events-none"
      style={{
        transform: collapsed
          ? 'translate(-50%, calc(100% - 34px))'
          : 'translate(-50%, 0)',
        transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
        maxWidth: 'min(920px, 94vw)',
        width: 'max-content',
      }}
    >
      {/* Attached Collapse / Expand Tab */}
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-expanded={!collapsed}
        aria-label={collapsed ? 'Show controls' : 'Hide controls'}
        className="pointer-events-auto inline-flex items-center gap-1.5 rounded-t-xl border border-b-0 px-3.5 py-1.5 text-xs font-medium tracking-wide cursor-pointer whitespace-nowrap transition-opacity hover:opacity-90"
        style={surfaceStyle}
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" />
            Controls
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" />
            Hide Controls
          </>
        )}
      </button>

      {/* Compact Control Dock (solid rgba surface, zero backdrop-filter over WebGL) */}
      <div
        className="pointer-events-auto flex flex-wrap items-center justify-center gap-x-3.5 gap-y-2 rounded-2xl border px-3.5 py-2.5 shadow-2xl"
        style={surfaceStyle}
      >
        {/* 3D Sculpture Mode Switcher */}
        <div className="flex items-center gap-1" role="group" aria-label="3D sculpture style">
          <Box className="w-3.5 h-3.5 mr-1 opacity-75 hidden sm:block" />
          {SCULPTURE_MODES.map((m) => {
            const active = sculptureMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectSculpture(m.id)}
                className="rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                style={
                  active
                    ? { backgroundColor: theme.buttonBg, color: theme.buttonText }
                    : { color: theme.textSecondary }
                }
              >
                {m.label}
              </button>
            );
          })}
        </div>

        <span className="hidden sm:block h-5 w-px" style={{ backgroundColor: theme.cardBorder }} />

        {/* Color Theme Switcher */}
        <div className="flex items-center gap-1" role="group" aria-label="Color theme">
          {(['obsidian', 'glacier', 'solar'] as VisualThemeId[]).map((id) => {
            const t = VISUAL_THEMES[id];
            const active = themeId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTheme(id)}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                style={
                  active
                    ? { backgroundColor: `${t.accentHex}38`, color: theme.textPrimary }
                    : { color: theme.textSecondary }
                }
              >
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: t.accentHex,
                    boxShadow: active ? `0 0 0 1.5px ${theme.textPrimary}` : 'none',
                  }}
                />
                {t.label}
              </button>
            );
          })}
        </div>

        <span className="hidden md:block h-5 w-px" style={{ backgroundColor: theme.cardBorder }} />

        {/* Kinetic Speed Control */}
        <label
          className="hidden md:inline-flex items-center gap-2 text-xs font-medium whitespace-nowrap shrink-0"
          style={{ color: theme.textSecondary }}
        >
          <Gauge className="w-3.5 h-3.5" />
          <span>Motion</span>
          <input
            type="range"
            min={0}
            max={2.2}
            step={0.1}
            value={speed}
            onChange={(e) => onSpeedChange(parseFloat(e.target.value))}
            aria-label="3D animation speed"
            className="studio-slider w-16"
            style={{ color: theme.accentHex }}
          />
        </label>

        <span className="hidden sm:block h-5 w-px" style={{ backgroundColor: theme.cardBorder }} />

        {/* Full-screen 3D Explore Toggle */}
        <button
          type="button"
          onClick={onToggleZen}
          aria-pressed={zenMode}
          className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          style={
            zenMode
              ? {
                  backgroundColor: theme.buttonBg,
                  color: theme.buttonText,
                  borderColor: theme.buttonBg,
                }
              : { borderColor: theme.cardBorder, color: theme.textPrimary }
          }
        >
          {zenMode ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          {zenMode ? 'Show Profile' : 'Explore 3D'}
        </button>
      </div>
    </div>
  );
}
