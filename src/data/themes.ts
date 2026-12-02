import type { ThemeId } from '../types';

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  subtitle: string;
  mode: 'dark' | 'light';
  bgSwatch: string;
  cardSwatch: string;
  accentSwatch: string;
  accent2Swatch: string;
}

export const APP_THEMES: ThemeMeta[] = [
  {
    id: 'carbon-flame',
    name: 'Carbón Fuego',
    subtitle: 'Oscuro cálido + Naranja',
    mode: 'dark',
    bgSwatch: '#0C0A09',
    cardSwatch: '#181412',
    accentSwatch: '#F97316',
    accent2Swatch: '#F59E0B',
  },
  {
    id: 'velvet-rose',
    name: 'Velvet Rosa',
    subtitle: 'Oscuro elegante + Fucsia',
    mode: 'dark',
    bgSwatch: '#140B12',
    cardSwatch: '#21131E',
    accentSwatch: '#EC4899',
    accent2Swatch: '#F43F5E',
  },
  {
    id: 'cyber-cyan',
    name: 'Noche Cyber',
    subtitle: 'Azul profundo + Cian',
    mode: 'dark',
    bgSwatch: '#090D16',
    cardSwatch: '#111827',
    accentSwatch: '#06B6D4',
    accent2Swatch: '#3B82F6',
  },
  {
    id: 'neon-lime',
    name: 'Obsidiana Neón',
    subtitle: 'Negro puro + Lima',
    mode: 'dark',
    bgSwatch: '#0A0D0A',
    cardSwatch: '#141914',
    accentSwatch: '#84CC16',
    accent2Swatch: '#22C55E',
  },
  {
    id: 'cosmos-purple',
    name: 'Púrpura Cosmos',
    subtitle: 'Índigo oscuro + Violeta',
    mode: 'dark',
    bgSwatch: '#0E0A18',
    cardSwatch: '#1A132B',
    accentSwatch: '#A855F7',
    accent2Swatch: '#EC4899',
  },
  {
    id: 'solar-light',
    name: 'Piedra Solar',
    subtitle: 'Claro cálido + Naranja',
    mode: 'light',
    bgSwatch: '#F6F4F0',
    cardSwatch: '#FFFFFF',
    accentSwatch: '#EA580C',
    accent2Swatch: '#D97706',
  },
  {
    id: 'blossom-pink',
    name: 'Rosa Blossom',
    subtitle: 'Claro suave + Rosa intenso',
    mode: 'light',
    bgSwatch: '#FDF2F8',
    cardSwatch: '#FFFFFF',
    accentSwatch: '#DB2777',
    accent2Swatch: '#E11D48',
  },
  {
    id: 'ocean-light',
    name: 'Océano Claro',
    subtitle: 'Celeste limpio + Azul real',
    mode: 'light',
    bgSwatch: '#F0F9FF',
    cardSwatch: '#FFFFFF',
    accentSwatch: '#0284C7',
    accent2Swatch: '#2563EB',
  },
];

export const THEME_MAP: Record<ThemeId, ThemeMeta> = APP_THEMES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ThemeId, ThemeMeta>
);
