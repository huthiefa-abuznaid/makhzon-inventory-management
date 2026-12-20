import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourceEnv = readFileSync(path.join(root, ".env"), "utf8");
const match = sourceEnv.match(/^DATABASE_URL=(.*)$/m);

if (!match) throw new Error("DATABASE_URL must be configured in the project .env file.");

const configuredUrl = match[1].trim().replace(/^["']|["']$/g, "");
const databaseUrl = new URL(configuredUrl);
if (
  databaseUrl.protocol !== "postgresql:" ||
  databaseUrl.hostname !== "127.0.0.1" ||
  databaseUrl.port !== "55432" ||
  databaseUrl.pathname !== "/makhzon_dev"
) {
  throw new Error("Database tests are restricted to the isolated local Makhzon cluster.");
}

databaseUrl.pathname = "/makhzon_test";
const env = { ...process.env, DATABASE_URL: databaseUrl.toString() };
const node = process.execPath;

for (const args of [
  [path.join(root, "node_modules", "prisma", "build", "index.js"), "migrate", "deploy"],
  [
    path.join(root, "node_modules", "vitest", "vitest.mjs"),
    "run",
    "--config",
    path.join(root, "vitest.database.config.mjs"),
    "src/tests/inventory-service.integration.test.js",
  ],
]) {
  const result = spawnSync(node, args, { cwd: root, env, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
