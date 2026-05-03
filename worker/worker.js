// Background worker — pops jobs off Redis and writes them to Postgres.
const Redis = require("ioredis");
const { Pool } = require("pg");

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";
const DATABASE_URL =
  process.env.DATABASE_URL || "postgres://app:app@localhost:5432/app";

const redis = new Redis(REDIS_URL);
const pool = new Pool({ connectionString: DATABASE_URL });

const SQL = `
CREATE TABLE IF NOT EXISTS jobs_processed (
  id SERIAL PRIMARY KEY,
  body TEXT NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;

async function loop() {
  await pool.query(SQL);
  console.log("worker: ready, waiting for jobs");
  while (true) {
    try {
      const item = await redis.brpop("jobs", 5);
      if (!item) continue;
      const [, body] = item;
      await pool.query("INSERT INTO jobs_processed (body) VALUES ($1)", [body]);
      console.log("worker: processed", body);
    } catch (err) {
      console.error("worker error:", err.message || err);
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
}

loop().catch((err) => {
  console.error("fatal:", err);
  process.exit(1);
});
