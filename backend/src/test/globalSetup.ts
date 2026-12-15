import { execSync } from "node:child_process";
import pg from "pg";
import "./testEnv.js";

// Runs once before all tests: make sure the test database exists and is migrated.
export default async function setup() {
  const url = new URL(process.env.DATABASE_URL!);
  const name = url.pathname.slice(1);
  url.pathname = "/postgres";

  const client = new pg.Client({ connectionString: url.toString() });
  await client.connect();
  const found = await client.query(
    "SELECT 1 FROM pg_database WHERE datname = $1",
    [name],
  );
  if (found.rowCount === 0) await client.query(`CREATE DATABASE "${name}"`);
  await client.end();

  execSync("npx prisma migrate deploy", { stdio: "inherit", env: process.env });
}