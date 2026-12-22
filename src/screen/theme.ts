import type { CSSProperties } from "react";
import type { Settings } from "../../shared/screen";

type Accent = { accent: string; tint: string; ink: string; onBg: string; onLine: string };

/** Each accent tuned for both themes: on light, darker so text on it stays readable. */
const ACCENTS: Record<Settings["accent"], { dark: Accent; light: Accent; label: string }> = {
  indigo: {
    label: "Indigo",
    dark: { accent: "#7b86e8", tint: "#20244a", ink: "#a3abf3", onBg: "#1a1c33", onLine: "#333a78" },
    light: { accent: "#4a58c9", tint: "#eef0fd", ink: "#3a47b0", onBg: "#eef0fd", onLine: "#b9c0f3" },
  },
  green: {
    label: "Green",
    dark: { accent: "#4fb38a", tint: "#15302a", ink: "#7fd3b0", onBg: "#142520", onLine: "#285a47" },
    light: { accent: "#2f8a65", tint: "#e6f5ee", ink: "#23704f", onBg: "#e6f5ee", onLine: "#a9dcc5" },
  },
  amber: {
    label: "Amber",
    dark: { accent: "#e0a04a", tint: "#33260f", ink: "#efc27f", onBg: "#2a2112", onLine: "#6b4d1c" },
    light: { accent: "#b7741a", tint: "#fbf0df", ink: "#8f5a12", onBg: "#fbf0df", onLine: "#ecc98f" },
  },
  pink: {
    label: "Pink",
    dark: { accent: "#d97ab8", tint: "#3a1d31", ink: "#ebabd5", onBg: "#2c1826", onLine: "#6e3a5d" },
    light: { accent: "#b44d93", tint: "#fbe9f4", ink: "#913a76", onBg: "#fbe9f4", onLine: "#eab5d8" },
  },
};

export const accentChoices = Object.entries(ACCENTS).map(([value, a]) => ({ value, label: a.label, swatch: a.dark.accent }));

/** Row height and gap, shared by the screen view and the builder's grid. */
export const DENSITY = {
  comfortable: { rowHeight: 72, gap: 12 },
  compact: { rowHeight: 56, gap: 8 },
} as const;

export const DEFAULT_SETTINGS: Settings = { theme: "dark", accent: "indigo", density: "comfortable" };

/** Props for the element that wraps a screen: its theme class and the accent's colours. */
export function themeProps(settings: Settings = DEFAULT_SETTINGS) {
  const a = ACCENTS[settings.accent][settings.theme];
  const d = DENSITY[settings.density];
  return {
    className: `screen-theme theme-${settings.theme} density-${settings.density}`,
    style: {
      "--accent": a.accent,
      "--accent-tint": a.tint,
      "--accent-ink": a.ink,
      "--on-bg": a.onBg,
      "--on-line": a.onLine,
      "--row": `${d.rowHeight}px`,
      "--gap": `${d.gap}px`,
    } as CSSProperties,
  };
}
