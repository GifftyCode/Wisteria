import pg from "pg";
import { runMigrations } from "../src/db/run-migrations.js";
import { testDatabaseUrl } from "./database.js";

export default async function setup() {
  const url = new URL(testDatabaseUrl);
  const name = url.pathname.slice(1);
  // Guard rail: this setup wipes the database it points at.
  if (!/^\w+_test$/.test(name)) throw new Error(`Refusing to reset "${name}": test database names end in _test`);

  url.pathname = "/postgres";
  const admin = new pg.Client({ connectionString: url.toString() });
  await admin.connect();
  await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
  await admin.query(`CREATE DATABASE ${name}`);
  await admin.end();

  await runMigrations(testDatabaseUrl);

  // Tests of other features get an unlimited plan; plans.test.ts sets the plan it needs.
  const db = new pg.Client({ connectionString: testDatabaseUrl });
  await db.connect();
  await db.query("ALTER TABLE organisations ALTER COLUMN plan SET DEFAULT 'enterprise'");
  await db.end();
}
