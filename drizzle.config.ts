import { defineConfig } from "drizzle-kit";

// `pnpm db:generate` writes SQL migrations for schema changes to
// drizzle/sqlite/. They're committed, and the server applies them at start.
export default defineConfig({
  dialect: "sqlite",
  schema: "./server/db/sqlite/schema.ts",
  out: "./drizzle/sqlite",
});
