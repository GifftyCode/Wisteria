/** Tests always use their own database, never the development one. */
export const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ?? "postgres://wisteria:wisteria@localhost:5433/wisteria_test";
