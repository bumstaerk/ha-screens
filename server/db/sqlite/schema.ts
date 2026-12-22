import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import type { Layout, Settings } from "../../../shared/screen";

// One table per dialect: SQLite here, Postgres (pgTable, jsonb) when it's added.
// Both are reached only through the ScreensRepo interface (../repo.ts).
export const screens = sqliteTable("screens", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  layout: text("layout", { mode: "json" }).$type<Layout>().notNull(),
  settings: text("settings", { mode: "json" }).$type<Partial<Settings>>().notNull().default({}),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});
