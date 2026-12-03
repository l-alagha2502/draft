import type { AccentColorId, ThemeMode } from '../types/et';

export interface AccentTokens {
  accent: string;
  accentFg: string;
  accentSubtle: string;
  accentSubtleFg: string;
}

const PRESET_TOKENS: Record<
  Exclude<AccentColorId, 'custom'>,
  { light: AccentTokens; dark: AccentTokens }
> = {
  ink: {
    light: {
      accent: '#18181b',
      accentFg: '#ffffff',
      accentSubtle: '#f4f4f5',
      accentSubtleFg: '#18181b',
    },
    dark: {
      accent: '#f4f4f5',
      accentFg: '#09090b',
      accentSubtle: '#27272a',
      accentSubtleFg: '#fafafa',
    },
  },
  blue: {
    light: {
      accent: '#2563eb',
      accentFg: '#ffffff',
      accentSubtle: '#eff6ff',
      accentSubtleFg: '#1d4ed8',
    },
    dark: {
      accent: '#3b82f6',
      accentFg: '#ffffff',
      accentSubtle: 'rgba(59, 130, 246, 0.14)',
      accentSubtleFg: '#93c5fd',
    },
  },
  emerald: {
    light: {
      accent: '#059669',
      accentFg: '#ffffff',
      accentSubtle: '#ecfdf5',
      accentSubtleFg: '#047857',
    },
    dark: {
      accent: '#10b981',
      accentFg: '#022c22',
      accentSubtle: 'rgba(16, 185, 129, 0.14)',
      accentSubtleFg: '#6ee7b7',
    },
  },
  amber: {
    light: {
      accent: '#d97706',
      accentFg: '#ffffff',
      accentSubtle: '#fffbeb',
      accentSubtleFg: '#b45309',
    },
    dark: {
      accent: '#f59e0b',
      accentFg: '#18181b',
      accentSubtle: 'rgba(245, 158, 11, 0.14)',
      accentSubtleFg: '#fcd34d',
    },
  },
  violet: {
    light: {
      accent: '#6d28d9',
      accentFg: '#ffffff',
      accentSubtle: '#f5f3ff',
      accentSubtleFg: '#5b21b6',
    },
    dark: {
      accent: '#8b5cf6',
      accentFg: '#ffffff',
      accentSubtle: 'rgba(139, 92, 246, 0.14)',
      accentSubtleFg: '#c4b5fd',
    },
  },
};

export function normalizeHexColor(value: string): string | null {
  const trimmed = value.trim();
  const fullMatch = /^#([0-9a-fA-F]{6})$/.exec(trimmed);
  if (fullMatch) return `#${fullMatch[1].toLowerCase()}`;
  const shortMatch = /^#([0-9a-fA-F]{3})$/.exec(trimmed);
  if (shortMatch) {
    const [r, g, b] = shortMatch[1].toLowerCase().split('');
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return null;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const normalized = normalizeHexColor(hex) ?? '#2563eb';
  const raw = normalized.slice(1);
  return {
    r: parseInt(raw.slice(0, 2), 16),
    g: parseInt(raw.slice(2, 4), 16),
    b: parseInt(raw.slice(4, 6), 16),
  };
}

function linearizeChannel(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return (
    0.2126 * linearizeChannel(r) +
    0.7152 * linearizeChannel(g) +
    0.0722 * linearizeChannel(b)
  );
}

export function getContrastForeground(hex: string): '#ffffff' | '#09090b' {
  const lum = getRelativeLuminance(hex);
  // Compare WCAG contrast against white (L=1) vs zinc-950 (L~0.003)
  const contrastWhite = 1.05 / (lum + 0.05);
  const contrastDark = (lum + 0.05) / 0.053;
  return contrastWhite >= contrastDark ? '#ffffff' : '#09090b';
}

function mixRgbWithTarget(
  rgb: { r: number; g: number; b: number },
  target: number,
  amount: number,
): string {
  const r = Math.round(rgb.r + (target - rgb.r) * amount);
  const g = Math.round(rgb.g + (target - rgb.g) * amount);
  const b = Math.round(rgb.b + (target - rgb.b) * amount);
  return `rgb(${r}, ${g}, ${b})`;
}

export function getAccentTokens(
  accentColor: AccentColorId,
  customHex: string | undefined,
  theme: ThemeMode,
): AccentTokens {
  if (accentColor !== 'custom') {
    return PRESET_TOKENS[accentColor][theme];
  }

  const safeHex = normalizeHexColor(customHex ?? '') ?? '#2563eb';
  const rgb = hexToRgb(safeHex);
  const lum = getRelativeLuminance(safeHex);
  const accentFg = getContrastForeground(safeHex);

  if (theme === 'dark') {
    // Ensure subtle foreground text stays bright and readable on dark surfaces
    const accentSubtleFg = lum < 0.35 ? mixRgbWithTarget(rgb, 255, 0.62) : safeHex;
    return {
      accent: safeHex,
      accentFg,
      accentSubtle: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.16)`,
      accentSubtleFg,
    };
  }

  // Light mode: ensure subtle foreground text is dark enough on light subtle surface
  const accentSubtleFg = lum > 0.28 ? mixRgbWithTarget(rgb, 15, 0.50) : safeHex;
  return {
    accent: safeHex,
    accentFg,
    accentSubtle: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.10)`,
    accentSubtleFg,
  };
}
