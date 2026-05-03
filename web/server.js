const express = require("express");
const Redis = require("ioredis");
const { Pool } = require("pg");

const PORT = parseInt(process.env.PORT, 10) || 3000;
const SESSION_SECRET =
  process.env.SESSION_SECRET || "dev-only-compose-secret-change-me";
const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";
const DATABASE_URL =
  process.env.DATABASE_URL || "postgres://app:app@localhost:5432/app";

const redis = new Redis(REDIS_URL, { lazyConnect: true });
const pool = new Pool({ connectionString: DATABASE_URL });

const app = express();
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ service: "compose-web", secret_len: SESSION_SECRET.length });
});

app.get("/healthz", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    if (redis.status !== "ready") await redis.connect().catch(() => {});
    res.status(200).type("text/plain").send("ok");
  } catch {
    res.status(503).type("text/plain").send("backing-deps-down");
  }
});

app.post("/jobs", async (req, res) => {
  const body = (req.body && req.body.body) || "";
  if (!body.trim()) return res.status(400).json({ error: "body required" });
  if (redis.status !== "ready") await redis.connect();
  await redis.lpush("jobs", body.trim());
  res.status(202).json({ enqueued: body.trim() });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`compose-web listening on ${PORT}`);
});
