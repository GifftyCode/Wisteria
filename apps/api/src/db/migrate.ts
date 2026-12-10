import { env } from "../env.js";
import { runMigrations } from "./run-migrations.js";

await runMigrations(env.DATABASE_URL);
console.log("Database is up to date.");
