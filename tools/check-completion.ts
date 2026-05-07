import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

interface CompletionCheck {
  area: string;
  status: "ready" | "sandbox" | "blocked";
  detail: string;
}

const root = process.cwd();
const packageJson = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as {
  scripts?: Record<string, string>;
};

const cloudFunctions = listCloudFunctions();
const deployManifest = readDeployManifest();
const productionApiImports = listServerImports(join(root, "client", "src", "api"));
const devApiImports = listServerImports(join(root, "client", "src", "dev-api"));

const checks: CompletionCheck[] = [
  scriptCheck("verification pipeline", "verify"),
  scriptCheck("M0 stage gate", "stage:m0"),
  scriptCheck("MVP stage gate", "stage:mvp"),
  scriptCheck("UAT smoke", "uat:smoke"),
  scriptCheck("economy simulation", "economy:sim"),
  scriptCheck("release gate", "release"),
  fileCheck("Cocos project", join(root, "client", "assets", "main.scene")),
  fileCheck("config schema", join(root, "config-schemas", "core-config.schema.json")),
  fileCheck("validated config samples", join(root, "config-data", "json", "m0-core.sample.json")),
  {
    area: "production client/server boundary",
    status: productionApiImports.length === 0 ? "ready" : "blocked",
    detail:
      productionApiImports.length === 0
        ? "client/src/api has no server cloudfunction imports"
        : productionApiImports.join(", "),
  },
  {
    area: "development fake adapters",
    status: devApiImports.length > 0 ? "sandbox" : "ready",
    detail:
      devApiImports.length > 0
        ? `${devApiImports.length} dev adapter files import fake cloudfunctions`
        : "no dev fake adapters detected",
  },
  {
    area: "deployable cloud functions",
    status:
      deployManifest.length > 0 &&
      deployManifest.every((name) => cloudFunctions.withMain.includes(name)) &&
      cloudFunctions.fakeOnly.length === 0
        ? "ready"
        : "blocked",
    detail: `manifest=${deployManifest.join(",")}; withMain=${cloudFunctions.withMain.join(",") || "none"}; fakeOnly=${cloudFunctions.fakeOnly.join(",") || "none"}`,
  },
  {
    area: "commercial launch gates",
    status: "blocked",
    detail:
      "requires real WeChat payment credentials, real-device preview, legal/material review, cloud pressure test, and ops/legal evidence",
  },
];

const blocked = checks.filter((check) => check.status === "blocked");
const sandbox = checks.filter((check) => check.status === "sandbox");

const repoBlockingChecks = blocked.filter((check) => check.area !== "commercial launch gates");

console.log(
  JSON.stringify(
    {
      status:
        repoBlockingChecks.length === 0
          ? blocked.length === 0
            ? "ready"
            : "repo_ready_external_gates_blocked"
          : "blocked",
      readyCount: checks.filter((check) => check.status === "ready").length,
      sandboxCount: sandbox.length,
      blockedCount: blocked.length,
      checks,
    },
    null,
    2,
  ),
);

if (repoBlockingChecks.length > 0) {
  process.exit(1);
}

function scriptCheck(area: string, script: string): CompletionCheck {
  return {
    area,
    status: typeof packageJson.scripts?.[script] === "string" ? "ready" : "blocked",
    detail: `package.json scripts.${script}`,
  };
}

function fileCheck(area: string, path: string): CompletionCheck {
  return {
    area,
    status: existsSync(path) ? "ready" : "blocked",
    detail: path,
  };
}

function listCloudFunctions(): { withMain: string[]; fakeOnly: string[] } {
  const dir = join(root, "server", "cloudfunctions");
  const withMain: string[] = [];
  const fakeOnly: string[] = [];

  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const indexPath = join(dir, entry.name, "index.ts");
    if (!existsSync(indexPath)) continue;

    const source = readFileSync(indexPath, "utf8");
    const hasMain =
      /export\s+(async\s+)?function\s+main\s*\(/.test(source) ||
      /export\s+const\s+main\s*=/.test(source);
    const hasFake = /export\s+class\s+Fake/.test(source);

    if (hasMain) withMain.push(entry.name);
    if (!hasMain && hasFake) fakeOnly.push(entry.name);
  }

  return { withMain: withMain.sort(), fakeOnly: fakeOnly.sort() };
}

function readDeployManifest(): string[] {
  const manifestPath = join(root, "dist", "server", "cloudfunctions.json");
  if (!existsSync(manifestPath)) return [];
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as { functions?: unknown };
  return Array.isArray(manifest.functions)
    ? manifest.functions.filter((item): item is string => typeof item === "string").sort()
    : [];
}

function listServerImports(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listServerImports(path));
    } else if (entry.isFile() && path.endsWith(".ts")) {
      const source = readFileSync(path, "utf8");
      if (source.includes("server/cloudfunctions")) {
        files.push(path);
      }
    }
  }

  return files.sort();
}
