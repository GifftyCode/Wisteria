import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { createDb } from "../src/db/client.js";
import { testDatabaseUrl } from "./database.js";

const { db, pool } = createDb(testDatabaseUrl);
const app = createApp({ db });
afterAll(() => pool.end());

describe("api", () => {
  it("reports health", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  it("returns JSON for unknown routes", async () => {
    const res = await request(app).get("/nope");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Not found" });
  });

  it("rejects malformed JSON with a 400", async () => {
    const res = await request(app).post("/health").set("Content-Type", "application/json").send("{");
    expect(res.status).toBe(400);
  });
});
