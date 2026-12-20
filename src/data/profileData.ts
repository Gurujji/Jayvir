export type VisualThemeId = 'obsidian' | 'glacier' | 'solar';

export type SculptureModeId = 'prism' | 'liquid' | 'knot';

export interface ProfileLink {
  id: 'website' | 'telegram' | 'contact' | 'coffee';
  title: string;
  subtitle: string;
  description: string;
  href: string;
  actionLabel: string;
  external: boolean;
  copyValue?: string;
  accent: string;
  comingSoon?: boolean;
}

export interface SocialLink {
  id: 'instagram' | 'x' | 'telegram';
  label: string;
  handle: string;
  href: string;
}

export interface VisualThemeConfig {
  id: VisualThemeId;
  label: string;
  bgHex: string;
  fogHex: string;
  fogDensity: number;
  floorHex: string;
  gridHex: string;
  primaryColor: string;
  secondaryColor: string;
  accentHex: string;
  rimLeftHex: string;
  rimRightHex: string;
  keyLightHex: string;
  keyIntensity: number;
  hemiSkyHex: string;
  hemiGroundHex: string;
  hemiIntensity: number;
  exposure: number;
  cardBg: string;
  cardBgHover: string;
  cardBorder: string;
  cardBorderHover: string;
  dockBg: string;
  textPrimary: string;
  textSecondary: string;
  roleText: string;
  scrimRgb: string;
  buttonBg: string;
  buttonText: string;
  glowCss: string;
}

export const PROFILE_DATA = {
  name: 'JAYVIR',
  role: 'Moderator & Community Manager',
  bio: 'Building beautiful web3 experiences and sharing my journey.',
  email: 'rathodjayvirsinh199@gmail.com',
  avatarUrl: '/profile.jpg',
};

export const PRIMARY_LINKS: ProfileLink[] = [
  {
    id: 'telegram',
    title: 'Telegram',
    subtitle: '@Jayvir9',
    description: 'Direct message for community moderation & web3 collaborations.',
    href: 'https://t.me/Jayvir9',
    actionLabel: 'Message on Telegram',
    external: true,
    copyValue: 'https://t.me/Jayvir9',
    accent: '#38bdf8',
  },
  {
    id: 'contact',
    title: 'Contact Me',
    subtitle: 'rathodjayvirsinh199@gmail.com',
    description: 'Send proposals, moderation roles, or partnership inquiries.',
    href: 'mailto:rathodjayvirsinh199@gmail.com',
    actionLabel: 'Send Email',
    external: false,
    copyValue: 'rathodjayvirsinh199@gmail.com',
    accent: '#a5b4fc',
  },
  {
    id: 'coffee',
    title: 'Buy Me a Coffee',
    subtitle: 'Support the Journey',
    description: 'Fuel the next community guide and web3 build.',
    href: 'https://buy-me-coffee-web.vercel.app/',
    actionLabel: 'Buy a Coffee',
    external: true,
    copyValue: 'https://buy-me-coffee-web.vercel.app/',
    accent: '#fbbf24',
  },
  {
    id: 'website',
    title: 'My Website',
    subtitle: 'Coming Soon',
    description: 'Portfolio, community case studies, and resources in progress.',
    href: '#website',
    actionLabel: 'Coming Soon',
    external: false,
    accent: '#cbd5e1',
    comingSoon: true,
  },
];

export const SOCIAL_LINKS: SocialLink[] = [
  {
    id: 'instagram',
    label: 'Instagram',
    handle: '@jayvir_9',
    href: 'https://www.instagram.com/jayvir_9?igsh=MWQ2ZHBzcXVlOGc5eg==',
  },
  {
    id: 'x',
    label: 'X',
    handle: '@Jayvir_09',
    href: 'https://x.com/Jayvir_09',
  },
  {
    id: 'telegram',
    label: 'Telegram',
    handle: '@Jayvir9',
    href: 'https://t.me/Jayvir9',
  },
];

export const VISUAL_THEMES: Record<VisualThemeId, VisualThemeConfig> = {
  obsidian: {
    id: 'obsidian',
    label: 'Obsidian',
    bgHex: '#050814',
    fogHex: '#050814',
    fogDensity: 0.032,
    floorHex: '#080e1f',
    gridHex: '#3b82f6',
    primaryColor: '#e2e8f0',
    secondaryColor: '#1e1b4b',
    accentHex: '#6366f1',
    rimLeftHex: '#7c3aed',
    rimRightHex: '#38bdf8',
    keyLightHex: '#f8fafc',
    keyIntensity: 2.4,
    hemiSkyHex: '#818cf8',
    hemiGroundHex: '#050814',
    hemiIntensity: 0.6,
    exposure: 1.18,
    cardBg: 'rgba(10, 15, 32, 0.94)',
    cardBgHover: 'rgba(18, 26, 52, 0.98)',
    cardBorder: 'rgba(203, 213, 225, 0.24)',
    cardBorderHover: 'rgba(165, 180, 252, 0.78)',
    dockBg: 'rgba(8, 13, 28, 0.96)',
    textPrimary: '#ffffff',
    textSecondary: '#cbd5e1',
    roleText: '#c7d2fe',
    scrimRgb: '5, 8, 20',
    buttonBg: '#ffffff',
    buttonText: '#050814',
    glowCss: 'rgba(99, 102, 241, 0.22)',
  },
  glacier: {
    id: 'glacier',
    label: 'Glacier',
    bgHex: '#031524',
    fogHex: '#031524',
    fogDensity: 0.03,
    floorHex: '#062238',
    gridHex: '#0ea5e9',
    primaryColor: '#e0f2fe',
    secondaryColor: '#0c4a6e',
    accentHex: '#06b6d4',
    rimLeftHex: '#0284c7',
    rimRightHex: '#67e8f9',
    keyLightHex: '#f0f9ff',
    keyIntensity: 2.45,
    hemiSkyHex: '#38bdf8',
    hemiGroundHex: '#031524',
    hemiIntensity: 0.65,
    exposure: 1.18,
    cardBg: 'rgba(5, 24, 42, 0.94)',
    cardBgHover: 'rgba(9, 39, 64, 0.98)',
    cardBorder: 'rgba(186, 230, 253, 0.26)',
    cardBorderHover: 'rgba(125, 211, 252, 0.8)',
    dockBg: 'rgba(4, 21, 36, 0.96)',
    textPrimary: '#ffffff',
    textSecondary: '#d6f0fc',
    roleText: '#a5f3fc',
    scrimRgb: '3, 21, 36',
    buttonBg: '#38bdf8',
    buttonText: '#031524',
    glowCss: 'rgba(6, 182, 212, 0.24)',
  },
  solar: {
    id: 'solar',
    label: 'Solar',
    bgHex: '#0d0a09',
    fogHex: '#0d0a09',
    fogDensity: 0.032,
    floorHex: '#171210',
    gridHex: '#d97706',
    primaryColor: '#f5d08a',
    secondaryColor: '#29201b',
    accentHex: '#f59e0b',
    rimLeftHex: '#ea580c',
    rimRightHex: '#fde68a',
    keyLightHex: '#fff5e0',
    keyIntensity: 2.5,
    hemiSkyHex: '#fbbf24',
    hemiGroundHex: '#0d0a09',
    hemiIntensity: 0.55,
    exposure: 1.15,
    cardBg: 'rgba(20, 15, 13, 0.94)',
    cardBgHover: 'rgba(34, 25, 20, 0.98)',
    cardBorder: 'rgba(253, 230, 138, 0.24)',
    cardBorderHover: 'rgba(251, 191, 36, 0.78)',
    dockBg: 'rgba(17, 13, 11, 0.96)',
    textPrimary: '#fffbeb',
    textSecondary: '#e5ddd1',
    roleText: '#fde68a',
    scrimRgb: '13, 10, 9',
    buttonBg: '#fbbf24',
    buttonText: '#0d0a09',
    glowCss: 'rgba(245, 158, 11, 0.22)',
  },
};
