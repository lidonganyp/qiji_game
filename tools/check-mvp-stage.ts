import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

interface CheckResult {
  name: string;
  ok: boolean;
  detail: string;
}

const root = process.cwd();
const checks: CheckResult[] = [
  checkPath("asset domain", join(root, "shared", "domain", "assets.ts")),
  checkPath("asset types", join(root, "shared", "types", "asset.types.ts")),
  checkPath("payment types", join(root, "shared", "types", "payment.types.ts")),
  checkPath("snapshot types", join(root, "shared", "types", "snapshot.types.ts")),
  checkPath("equipment types", join(root, "shared", "types", "equipment.types.ts")),
  checkPath("refine types", join(root, "shared", "types", "refine.types.ts")),
  checkPath("in-memory asset store", join(root, "server", "runtime", "inMemoryAssetStore.ts")),
  checkPath("forge asset grant", join(root, "server", "cloudfunctions", "forge", "index.ts")),
  checkPath(
    "payment sandbox cloudfunction",
    join(root, "server", "cloudfunctions", "payment", "index.ts"),
  ),
  checkPath(
    "share card cloudfunction",
    join(root, "server", "cloudfunctions", "share", "index.ts"),
  ),
  checkPath(
    "snapshot cloudfunction",
    join(root, "server", "cloudfunctions", "snapshot", "index.ts"),
  ),
  checkPath(
    "equipment cloudfunction",
    join(root, "server", "cloudfunctions", "equipment", "index.ts"),
  ),
  checkPath("refine cloudfunction", join(root, "server", "cloudfunctions", "refine", "index.ts")),
  checkPath("analytics collector", join(root, "server", "runtime", "analyticsCollector.ts")),
  checkPath("payment sandbox smoke", join(root, "tools", "mvp-payment-smoke.ts")),
  checkPath("share card smoke", join(root, "tools", "mvp-share-smoke.ts")),
  checkPath("snapshot smoke", join(root, "tools", "mvp-snapshot-smoke.ts")),
  checkPath("equipment smoke", join(root, "tools", "mvp-equipment-smoke.ts")),
  checkPath("refine smoke", join(root, "tools", "mvp-refine-smoke.ts")),
  checkPath("asset tests", join(root, "tests", "assets.test.ts")),
  checkPath("equipment tests", join(root, "tests", "equipment.test.ts")),
  checkPath("refine tests", join(root, "tests", "refine.test.ts")),
  checkPath("economy tests", join(root, "tests", "economy.test.ts")),
  checkPath("payment sandbox tests", join(root, "tests", "payment-sandbox.test.ts")),
  checkPath("share and analytics tests", join(root, "tests", "share-and-analytics.test.ts")),
  checkPath("snapshot tests", join(root, "tests", "snapshot.test.ts")),
  checkPath(
    "Cocos forge runtime VM",
    join(root, "client", "assets", "script", "game", "forge", "M0ForgeRuntimeVm.ts"),
  ),
  checkFileIncludes(
    "Cocos panel uses runtime VM",
    join(root, "client", "assets", "script", "game", "forge", "M0ForgeRuntimePanel.ts"),
    "M0ForgeRuntimeVm",
  ),
  checkPackageScript("mvp:payment"),
  checkPackageScript("mvp:share"),
  checkPackageScript("mvp:snapshot"),
  checkPackageScript("mvp:equipment"),
  checkPackageScript("mvp:refine"),
  checkPackageScript("economy:sim"),
  checkConfigRecord("refine_010"),
  checkConfigRecord("shop_mvp_sandbox_lingshi_001"),
  checkConfigRecord("share_equipment_mvp_001"),
  checkFileIncludes(
    "forge complete returns asset snapshot",
    join(root, "shared", "types", "forge.types.ts"),
    "assetSnapshot",
  ),
  checkFileIncludes(
    "config semantic validation",
    join(root, "tools", "config-pub", "validate.ts"),
    "checkSemanticRules",
  ),
];

const failed = checks.filter((check) => !check.ok);
console.log(JSON.stringify({ status: failed.length === 0 ? "ready" : "blocked", checks }, null, 2));

if (failed.length > 0) {
  process.exit(1);
}

function checkPath(name: string, path: string): CheckResult {
  return {
    name,
    ok: existsSync(path),
    detail: path,
  };
}

function checkPackageScript(scriptName: string): CheckResult {
  const packagePath = join(root, "package.json");
  if (!existsSync(packagePath)) {
    return { name: `package script ${scriptName}`, ok: false, detail: `${packagePath} missing` };
  }

  const payload = JSON.parse(readFileSync(packagePath, "utf8")) as {
    scripts?: Record<string, string>;
  };

  return {
    name: `package script ${scriptName}`,
    ok: typeof payload.scripts?.[scriptName] === "string",
    detail: `package.json scripts.${scriptName}`,
  };
}

function checkConfigRecord(recordId: string): CheckResult {
  const configPath = join(root, "config-data", "json", "m0-core.sample.json");
  if (!existsSync(configPath)) {
    return { name: `config record ${recordId}`, ok: false, detail: `${configPath} missing` };
  }

  const content = readFileSync(configPath, "utf8");
  return {
    name: `config record ${recordId}`,
    ok: content.includes(`"id": "${recordId}"`),
    detail: configPath,
  };
}

function checkFileIncludes(name: string, path: string, expected: string): CheckResult {
  if (!existsSync(path)) {
    return { name, ok: false, detail: `${path} missing` };
  }

  return {
    name,
    ok: readFileSync(path, "utf8").includes(expected),
    detail: path,
  };
}
