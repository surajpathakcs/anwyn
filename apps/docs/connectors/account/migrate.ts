// Makes the tables, or adds what's missing: npx tsx connectors/account/migrate.ts
import { getMigrations } from "better-auth/db/migration";
import { auth } from "./auth";

const { runMigrations } = await getMigrations(auth.options);
await runMigrations();
