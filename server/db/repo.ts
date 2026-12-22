// The storage boundary. Routes only see this interface, so adding Postgres
// (or another database) means a new implementation, not new routes.
import type { Layout, Screen, Settings } from "../../shared/screen";

export interface NewScreen {
  name: string;
  layout: Layout;
  settings: Settings;
}

export interface ScreensRepo {
  list(): Promise<Screen[]>;
  get(id: string): Promise<Screen | undefined>;
  create(input: NewScreen): Promise<Screen>;
  update(id: string, patch: Partial<NewScreen>): Promise<Screen | undefined>;
  remove(id: string): Promise<boolean>;
  close(): Promise<void>;
}

/** "Living room" -> "living-room"; falls back to "screen". */
export function slugify(name: string) {
  const slug = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug || "screen";
}

/** The first of base, base-2, base-3, … that `taken` doesn't contain. */
export function uniqueSlug(base: string, taken: Set<string>) {
  if (!taken.has(base)) return base;
  for (let i = 2; ; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`;
}
