import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { asc, eq } from "drizzle-orm";
import { screens } from "./schema";
import { slugify, uniqueSlug, type NewScreen, type ScreensRepo } from "../repo";
import { settingsSchema, type Screen } from "../../../shared/screen";

type Row = typeof screens.$inferSelect;

const toScreen = (r: Row): Screen => ({
  id: r.id,
  slug: r.slug,
  name: r.name,
  layout: r.layout,
  // Fills in defaults, for rows saved before a setting existed.
  settings: settingsSchema.parse(r.settings ?? {}),
  createdAt: r.createdAt.toISOString(),
  updatedAt: r.updatedAt.toISOString(),
});

export function openSqlite(file: string, migrationsFolder: string): ScreensRepo {
  if (file !== ":memory:") mkdirSync(dirname(resolve(file)), { recursive: true });
  const sqlite = new Database(file);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  const db = drizzle(sqlite);
  migrate(db, { migrationsFolder });

  const slugs = () => new Set(db.select({ slug: screens.slug }).from(screens).all().map((r) => r.slug));

  return {
    async list() {
      return db.select().from(screens).orderBy(asc(screens.name)).all().map(toScreen);
    },
    async get(id) {
      const row = db.select().from(screens).where(eq(screens.id, id)).get();
      return row && toScreen(row);
    },
    async create(input: NewScreen) {
      const now = new Date();
      const row = db
        .insert(screens)
        .values({
          id: randomUUID(),
          slug: uniqueSlug(slugify(input.name), slugs()),
          name: input.name,
          layout: input.layout,
          settings: input.settings,
          createdAt: now,
          updatedAt: now,
        })
        .returning()
        .get();
      return toScreen(row);
    },
    async update(id, patch) {
      const current = db.select().from(screens).where(eq(screens.id, id)).get();
      if (!current) return undefined;
      const renamed = patch.name !== undefined && patch.name !== current.name;
      const taken = slugs();
      taken.delete(current.slug);
      const row = db
        .update(screens)
        .set({
          ...(patch.name !== undefined && { name: patch.name }),
          ...(renamed && { slug: uniqueSlug(slugify(patch.name!), taken) }),
          ...(patch.layout !== undefined && { layout: patch.layout }),
          ...(patch.settings !== undefined && { settings: patch.settings }),
          updatedAt: new Date(),
        })
        .where(eq(screens.id, id))
        .returning()
        .get();
      return toScreen(row);
    },
    async remove(id) {
      return db.delete(screens).where(eq(screens.id, id)).run().changes > 0;
    },
    async close() {
      sqlite.close();
    },
  };
}
