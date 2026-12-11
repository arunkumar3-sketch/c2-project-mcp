import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadDotenv } from "dotenv";

function findMonorepoRoot(startDir: string): string | null {
  let dir = startDir;
  for (let i = 0; i < 12; i += 1) {
    const pkgPath = join(dir, "package.json");
    if (existsSync(pkgPath)) {
      try {
        const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as {
          name?: string;
        };
        if (pkg.name === "secure-knowledge-assistant") {
          return dir;
        }
      } catch {
        /* ignore */
      }
    }
    const parent = dirname(dir);
    if (parent === dir) {
      break;
    }
    dir = parent;
  }
  return null;
}

let loaded = false;

/** Load `.env` from the monorepo root (idempotent). */
export function bootstrapEnv(): void {
  if (loaded) {
    return;
  }
  const fromModule = dirname(fileURLToPath(import.meta.url));
  const root =
    findMonorepoRoot(process.cwd()) ?? findMonorepoRoot(fromModule);
  if (root) {
    const envPath = join(root, ".env");
    if (existsSync(envPath)) {
      loadDotenv({ path: envPath });
    }
  }
  loaded = true;
}