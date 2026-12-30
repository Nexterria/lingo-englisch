/**
 * Creates or updates the tables with the files in drizzle/.
 *
 * Until 2026-12 the tables were made with "drizzle-kit push", which leaves
 * no record of what was done. Such a database is recognised by its tables:
 * the migrations it already contains are noted as done, and only the newer
 * ones run. Nothing is deleted.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

import dotenv from "dotenv";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

dotenv.config({ path: ".env.local" });
dotenv.config();

const FOLDER = path.resolve("drizzle");

/** A table that exists only from this migration on. */
const PROBES: [tag: string, table: string][] = [
  ["0000_lyrical_lady_vermin", "courses"],
  ["0001_narrow_frank_castle", "chat_messages"],
  ["0002_current_state", "game_results"],
  ["0003_skills_and_notebooks", "exercise_attempts"],
];

const baseline = async (pool: Pool) => {
  const exists = async (table: string) =>
    (await pool.query("select to_regclass($1) as t", [table])).rows[0].t !==
    null;
  if (!(await exists("public.courses"))) return 0;
  await pool.query("create schema if not exists drizzle");
  await pool.query(
    `create table if not exists drizzle.__drizzle_migrations
       (id serial primary key, hash text not null, created_at bigint)`
  );
  const done = await pool.query(
    "select 1 from drizzle.__drizzle_migrations limit 1"
  );
  if (done.rowCount) return 0;

  const journal = JSON.parse(
    readFileSync(path.join(FOLDER, "meta/_journal.json"), "utf8")
  ) as { entries: { tag: string; when: number }[] };
  let noted = 0;
  for (const [tag, table] of PROBES) {
    if (!(await exists(`public.${table}`))) break;
    const entry = journal.entries.find((e) => e.tag === tag);
    if (!entry) throw new Error(`Migration ${tag} is missing.`);
    const sql = readFileSync(path.join(FOLDER, `${tag}.sql`), "utf8");
    await pool.query(
      "insert into drizzle.__drizzle_migrations (hash, created_at) values ($1, $2)",
      [createHash("sha256").update(sql).digest("hex"), entry.when]
    );
    noted++;
  }
  return noted;
};

const main = async () => {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set.");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const noted = await baseline(pool);
  if (noted) console.log(`Existing tables: ${noted} migrations noted as done.`);
  await migrate(drizzle(pool), { migrationsFolder: FOLDER });
  console.log("Tables are up to date.");
  await pool.end();
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
