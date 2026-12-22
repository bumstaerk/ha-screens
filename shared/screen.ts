// What a screen is, shared by the API (validation) and the app (types).
// A screen is data, not code: a grid and the cards placed on it. The app
// looks each card's `type` up in its card registry and draws it.
import { z } from "zod";

export const cardSchema = z.object({
  /** Stable within the screen, so edits and drags can refer to a card. */
  id: z.string().min(1).max(64),
  /** A card type from the app's registry, e.g. "room", "clock", "scene". */
  type: z.string().min(1).max(64),
  /** Position and size in grid cells. */
  x: z.int().min(0),
  y: z.int().min(0),
  w: z.int().min(1),
  h: z.int().min(1),
  /** The card type's own settings: which area, which style, what to show. */
  options: z.record(z.string(), z.unknown()).default({}),
});

export const layoutSchema = z.object({
  columns: z.int().min(1).max(24).default(12),
  cards: z.array(cardSchema).max(200).default([]),
});

/** How a whole screen looks. Each setting has a default, so old screens and partial input still parse. */
export const settingsSchema = z.object({
  theme: z.enum(["dark", "light"]).default("dark"),
  accent: z.enum(["indigo", "green", "amber", "pink"]).default("indigo"),
  /** Compact: shorter rows, smaller gaps. */
  density: z.enum(["comfortable", "compact"]).default("comfortable"),
});

export const screenInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  layout: layoutSchema.default({ columns: 12, cards: [] }),
  settings: settingsSchema.default({ theme: "dark", accent: "indigo", density: "comfortable" }),
});

/** Only what's sent changes. Built without the defaults above: zod fills a default in for a missing field, which would reset it. */
export const screenPatchSchema = z
  .object({
    name: screenInputSchema.shape.name,
    layout: layoutSchema,
    settings: settingsSchema,
  })
  .partial();

export type Card = z.infer<typeof cardSchema>;
export type Layout = z.infer<typeof layoutSchema>;
export type Settings = z.infer<typeof settingsSchema>;
export type ScreenInput = z.input<typeof screenInputSchema>;
export type ScreenPatch = z.input<typeof screenPatchSchema>;

export interface Screen {
  id: string;
  /** URL-friendly and unique, made from the name: "Home" -> "home". */
  slug: string;
  name: string;
  layout: Layout;
  settings: Settings;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}
