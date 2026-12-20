import { ArrowUpRight, Check, Coffee, Copy, Globe, Mail, Send } from 'lucide-react';
import { useRef, useState } from 'react';
import type { ProfileLink, VisualThemeConfig } from '../data/profileData';

interface TiltLinkCardProps {
  link: ProfileLink;
  theme: VisualThemeConfig;
}

function getLinkIcon(id: ProfileLink['id']) {
  switch (id) {
    case 'telegram':
      return <Send className="w-5 h-5" />;
    case 'contact':
      return <Mail className="w-5 h-5" />;
    case 'coffee':
      return <Coffee className="w-5 h-5" />;
    case 'website':
      return <Globe className="w-5 h-5" />;
  }
}

export function TiltLinkCard({ link, theme }: TiltLinkCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [transform, setTransform] = useState('perspective(1000px) rotateX(0deg) rotateY(0deg) translateZ(0px)');
  const [spot, setSpot] = useState({ x: 50, y: 50, visible: false });
  const [hovered, setHovered] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotY = (px - 0.5) * 14;
    const rotX = (0.5 - py) * 12;
    setTransform(`perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateZ(10px)`);
    setSpot({ x: px * 100, y: py * 100, visible: true });
  };

  const handleLeave = () => {
    setHovered(false);
    setTransform('perspective(1000px) rotateX(0deg) rotateY(0deg) translateZ(0px)');
    setSpot((s) => ({ ...s, visible: false }));
  };

  const handleCopy = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!link.copyValue) return;
    try {
      await navigator.clipboard.writeText(link.copyValue);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // silent fallback
    }
  };

  const innerContent = (
    <div
      ref={cardRef}
      onPointerEnter={() => setHovered(true)}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className="tilt-card relative h-full overflow-hidden rounded-2xl border p-5 flex flex-col justify-between gap-4"
      style={{
        transform,
        backgroundColor: hovered ? theme.cardBgHover : theme.cardBg,
        borderColor: hovered ? theme.cardBorderHover : theme.cardBorder,
        boxShadow: hovered
          ? `0 20px 44px -18px rgba(0,0,0,0.72), 0 0 0 1px ${link.accent}33`
          : '0 12px 30px -18px rgba(0,0,0,0.6)',
      }}
    >
      {/* Subtle cursor-tracking specular sheen */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-200"
        style={{
          opacity: spot.visible ? 1 : 0,
          background: `radial-gradient(240px circle at ${spot.x}% ${spot.y}%, ${link.accent}28, transparent 70%)`,
        }}
      />

      {/* Top row: Sculpted Icon + Action Affordance */}
      <div className="relative z-10 flex items-start justify-between gap-3">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
          style={{
            backgroundColor: `${link.accent}1f`,
            borderColor: `${link.accent}55`,
            color: link.accent,
            transform: 'translateZ(18px)',
          }}
        >
          {getLinkIcon(link.id)}
        </span>

        <div className="flex items-center gap-1.5" style={{ transform: 'translateZ(16px)' }}>
          {link.copyValue && (
            <button
              type="button"
              onClick={handleCopy}
              title={`Copy ${link.title}`}
              aria-label={`Copy ${link.title}`}
              className="flex h-8 w-8 items-center justify-center rounded-lg border transition-colors hover:opacity-100 opacity-95 cursor-pointer"
              style={{
                borderColor: theme.cardBorder,
                color: theme.textPrimary,
                backgroundColor: 'rgba(255,255,255,0.06)',
              }}
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          )}
          {!link.comingSoon && (
            <span
              className="flex h-8 w-8 items-center justify-center rounded-lg transition-transform duration-150"
              style={{
                color: theme.textPrimary,
                transform: hovered ? 'translate(2px, -2px)' : 'none',
              }}
            >
              <ArrowUpRight className="w-4 h-4" />
            </span>
          )}
        </div>
      </div>

      {/* Bottom copy: Title + crisp legible Subtitle */}
      <div className="relative z-10 min-w-0" style={{ transform: 'translateZ(14px)' }}>
        <h3
          className="font-display text-lg font-semibold leading-tight tracking-[0.01em] truncate"
          style={{ color: theme.textPrimary }}
        >
          {link.title}
        </h3>
        <p
          title={link.subtitle}
          className="mt-1 text-[13px] font-medium leading-snug tracking-[0.01em] truncate"
          style={{ color: theme.textSecondary }}
        >
          {link.subtitle}
        </p>
      </div>
    </div>
  );

  if (link.comingSoon) {
    return (
      <div className="h-full" aria-label={`${link.title} — Coming Soon`}>
        {innerContent}
      </div>
    );
  }

  return (
    <a
      href={link.href}
      target={link.external ? '_blank' : undefined}
      rel={link.external ? 'noopener noreferrer' : undefined}
      className="block h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-2xl"
    >
      {innerContent}
    </a>
  );
}
