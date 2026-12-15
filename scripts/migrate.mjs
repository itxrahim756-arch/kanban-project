import { readFile } from "node:fs/promises";
import nextEnv from "@next/env";
import { Client } from "pg";

nextEnv.loadEnvConfig(process.cwd());

const connectionString = process.env.NEXT_CONNECTION_STRING;
if (!connectionString) {
  throw new Error("NEXT_CONNECTION_STRING is missing from frontend/.env.local.");
}

const sql = await readFile(
  new URL("../supabase/migrations/202612120001_initial_board.sql", import.meta.url),
  "utf8"
);
const client = new Client({ connectionString });
let connected = false;

try {
  await client.connect();
  connected = true;
  await client.query("begin");
  await client.query(sql);
  await client.query("commit");
  console.log("Supabase board schema and sample data applied.");
} catch (error) {
  if (connected) await client.query("rollback").catch(() => undefined);
  const details = error instanceof Error ? error.message.replaceAll(connectionString, "[database connection redacted]") : "Unknown database error.";
  console.error(`Could not apply the Supabase migration: ${details}`);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => undefined);
}
