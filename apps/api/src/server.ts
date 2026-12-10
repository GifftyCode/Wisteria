import { createApp } from "./app.js";
import { createDb } from "./db/client.js";
import { env } from "./env.js";

const { db, pool } = createDb(env.DATABASE_URL);

const server = createApp({ db }).listen(env.PORT, () => {
  console.log(`API listening on http://localhost:${env.PORT}`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    server.close(() => void pool.end());
  });
}
