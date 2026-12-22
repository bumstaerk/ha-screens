import { resolve } from "node:path";
import { openSqlite } from "./sqlite/repo";
import type { ScreensRepo } from "./repo";

/**
 * Picks the database from DATABASE_URL:
 *   file:/data/ha-screens.db   SQLite (the default)
 *   file::memory:              SQLite in memory (tests)
 *   postgres://…               not yet: a Postgres repo goes here
 */
export function openRepo(databaseUrl: string): ScreensRepo {
  const url = databaseUrl.trim();
  if (url.startsWith("file:")) {
    // Relative to the working directory: the project root in dev, /app in the image.
    const migrations = resolve(process.env.MIGRATIONS_DIR ?? "drizzle/sqlite");
    return openSqlite(url.slice("file:".length), migrations);
  }
  if (/^postgres(ql)?:\/\//.test(url)) {
    throw new Error("Postgres isn't supported yet: use a file: DATABASE_URL (SQLite) for now.");
  }
  throw new Error(`Unknown DATABASE_URL scheme: ${url.split(":")[0]}`);
}
