import { Instagram, Mail, Send } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BottomDock } from './components/BottomDock';
import { TiltLinkCard } from './components/TiltLinkCard';
import {
  PRIMARY_LINKS,
  PROFILE_DATA,
  SOCIAL_LINKS,
  VISUAL_THEMES,
  type SculptureModeId,
  type VisualThemeId,
} from './data/profileData';
import { KineticStudioEngine } from './three/KineticStudioEngine';

function renderSocialIcon(id: 'instagram' | 'x' | 'telegram') {
  if (id === 'instagram') return <Instagram className="w-4 h-4" />;
  if (id === 'telegram') return <Send className="w-4 h-4" />;
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-4 h-4"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<KineticStudioEngine | null>(null);

  const [themeId, setThemeId] = useState<VisualThemeId>('obsidian');
  const [sculptureMode, setSculptureMode] = useState<SculptureModeId>('prism');
  const [speed, setSpeed] = useState(1.0);
  const [zenMode, setZenMode] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const theme = VISUAL_THEMES[themeId];

  // Mount Three.js Kinetic Studio Engine once inside isolated ref container
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const engine = new KineticStudioEngine(container, (lost) => {
      setContextLost(lost);
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Keyboard shortcuts: H toggles bottom dock, Z toggles Explore 3D Zen mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'z' || e.key === 'Z') {
        setZenMode((prev) => {
          const next = !prev;
          engineRef.current?.setZenMode(next);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectTheme = useCallback((id: VisualThemeId) => {
    setThemeId(id);
    engineRef.current?.setTheme(id);
  }, []);

  const handleSelectSculpture = useCallback((mode: SculptureModeId) => {
    setSculptureMode(mode);
    engineRef.current?.setSculptureMode(mode);
  }, []);

  const handleSpeedChange = useCallback((val: number) => {
    setSpeed(val);
    engineRef.current?.setSpeed(val);
  }, []);

  const handleToggleZen = useCallback(() => {
    setZenMode((prev) => {
      const next = !prev;
      engineRef.current?.setZenMode(next);
      return next;
    });
  }, []);

  return (
    <div
      className="relative w-screen h-screen overflow-hidden"
      style={{ backgroundColor: theme.bgHex, color: theme.textPrimary }}
    >
      {/* Full-Bleed Live Interactive 3D WebGL Stage */}
      <div
        ref={canvasMountRef}
        className="fixed inset-0 w-full h-full z-0 cursor-grab active:cursor-grabbing"
      />

      {/* WebGL Context Loss Fallback */}
      {contextLost && (
        <div
          className="fixed inset-0 z-0 pointer-events-none"
          style={{
            background: `radial-gradient(circle at 70% 45%, ${theme.glowCss}, ${theme.bgHex} 62%)`,
          }}
        />
      )}

      {/* Subtle Readability Scrims so words stay razor-sharp over live 3D motion */}
      <div
        className="fixed inset-x-0 top-0 h-28 z-[5] pointer-events-none"
        style={{
          background: `linear-gradient(to bottom, rgba(${theme.scrimRgb}, 0.88) 0%, rgba(${theme.scrimRgb}, 0.35) 55%, rgba(${theme.scrimRgb}, 0) 100%)`,
        }}
      />
      <div
        className="fixed inset-0 z-[5] pointer-events-none transition-opacity duration-300"
        style={{
          opacity: zenMode ? 0 : 1,
          background: `linear-gradient(to right, rgba(${theme.scrimRgb}, 0.90) 0%, rgba(${theme.scrimRgb}, 0.72) 38%, rgba(${theme.scrimRgb}, 0.18) 62%, rgba(${theme.scrimRgb}, 0) 80%)`,
        }}
      />

      {/* Clean 3-Zone Top Bar Contract */}
      <header className="fixed top-0 left-0 right-0 z-20 flex items-center justify-between gap-8 px-6 lg:px-10 py-5 pointer-events-none">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => {
            if (zenMode) handleToggleZen();
          }}
          className="pointer-events-auto font-display text-xl font-bold tracking-[0.01em] whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-80"
          style={{ color: theme.textPrimary }}
        >
          {PROFILE_DATA.name}
        </button>

        {/* Zone 2: Minimal navigation links */}
        <nav
          aria-label="Primary navigation"
          className="pointer-events-auto hidden md:flex items-center gap-7 text-sm font-medium tracking-[0.01em]"
        >
          <button
            type="button"
            onClick={() => {
              if (zenMode) handleToggleZen();
            }}
            className="whitespace-nowrap shrink-0 transition-opacity hover:opacity-100 cursor-pointer"
            style={{ color: !zenMode ? theme.textPrimary : theme.textSecondary }}
          >
            Profile
          </button>
          <button
            type="button"
            onClick={() => {
              if (!zenMode) handleToggleZen();
            }}
            className="whitespace-nowrap shrink-0 transition-opacity hover:opacity-100 cursor-pointer"
            style={{ color: zenMode ? theme.textPrimary : theme.textSecondary }}
          >
            Explore 3D
          </button>
          <a
            href="https://t.me/Jayvir9"
            target="_blank"
            rel="noopener noreferrer"
            className="whitespace-nowrap shrink-0 transition-opacity hover:opacity-100"
            style={{ color: theme.textSecondary }}
          >
            Telegram
          </a>
          <a
            href="https://x.com/Jayvir_09"
            target="_blank"
            rel="noopener noreferrer"
            className="whitespace-nowrap shrink-0 transition-opacity hover:opacity-100"
            style={{ color: theme.textSecondary }}
          >
            X
          </a>
        </nav>

        {/* Zone 3: Primary action */}
        <a
          href={`mailto:${PROFILE_DATA.email}`}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
          style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
        >
          <Mail className="w-3.5 h-3.5" />
          Contact
        </a>
      </header>

      {/* Editorial Asymmetric Content Layer (pointer-events-none so right half orbits freely) */}
      <main
        className="relative z-10 h-full w-full pointer-events-none flex items-center px-6 lg:px-10 pt-20 pb-24 transition-all duration-300"
        style={{
          opacity: zenMode ? 0 : 1,
          transform: zenMode ? 'translateX(-28px)' : 'translateX(0)',
        }}
      >
        <div
          className={`w-full max-w-[580px] max-h-full overflow-y-auto py-2 pr-1 ${
            zenMode ? 'pointer-events-none' : 'pointer-events-auto'
          }`}
          style={{ scrollbarWidth: 'none' }}
        >
          {/* Profile Identity Header */}
          <div className="flex items-center gap-4">
            <div
              className="relative h-20 w-20 sm:h-24 sm:w-24 shrink-0 overflow-hidden rounded-3xl border-2 shadow-2xl"
              style={{ borderColor: theme.cardBorderHover }}
            >
              {!avatarError ? (
                <img
                  src={PROFILE_DATA.avatarUrl}
                  alt="Jayvir avatar"
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div
                  className="flex h-full w-full items-center justify-center font-display text-2xl font-bold"
                  style={{ backgroundColor: theme.accentHex, color: '#ffffff' }}
                >
                  JV
                </div>
              )}
            </div>

            <div className="min-w-0">
              <h1
                className="font-display font-bold leading-[1.04] tracking-[0.01em]"
                style={{
                  fontSize: 'clamp(2.5rem, 5vw, 3.75rem)',
                  color: theme.textPrimary,
                  textWrap: 'balance',
                  textShadow: '0 2px 18px rgba(0,0,0,0.55)',
                }}
              >
                {PROFILE_DATA.name}
              </h1>
              <p
                className="mt-1.5 text-[15px] font-semibold tracking-[0.01em]"
                style={{
                  color: theme.roleText,
                  textShadow: '0 1px 12px rgba(0,0,0,0.65)',
                }}
              >
                {PROFILE_DATA.role}
              </p>
            </div>
          </div>

          <p
            className="mt-5 text-[15px] sm:text-base font-medium leading-relaxed tracking-[0.01em] max-w-[46ch]"
            style={{
              color: theme.textSecondary,
              textShadow: '0 1px 12px rgba(0,0,0,0.65)',
            }}
          >
            {PROFILE_DATA.bio}
          </p>

          {/* Clean Social Row */}
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            {SOCIAL_LINKS.map((s) => (
              <a
                key={s.id}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-[13px] font-semibold tracking-[0.01em] transition-all duration-150 hover:-translate-y-0.5 whitespace-nowrap shadow-md"
                style={{
                  backgroundColor: theme.cardBg,
                  borderColor: theme.cardBorder,
                  color: theme.textPrimary,
                }}
              >
                {renderSocialIcon(s.id)}
                <span>{s.handle}</span>
              </a>
            ))}
          </div>

          {/* 2x2 Tactile 3D-Tilt Link Cards */}
          <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {PRIMARY_LINKS.map((link) => (
              <TiltLinkCard key={link.id} link={link} theme={theme} />
            ))}
          </div>
        </div>
      </main>

      {/* Compact Collapsible Bottom Control Dock */}
      <BottomDock
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((prev) => !prev)}
        themeId={themeId}
        theme={theme}
        onSelectTheme={handleSelectTheme}
        sculptureMode={sculptureMode}
        onSelectSculpture={handleSelectSculpture}
        speed={speed}
        onSpeedChange={handleSpeedChange}
        zenMode={zenMode}
        onToggleZen={handleToggleZen}
      />
    </div>
  );
}
