import fs from "node:fs";
import path from "node:path";

const projectRoot = process.cwd();
const targetRoot = path.join(
  projectRoot,
  "client",
  "temp",
  "programming",
  "packer-driver",
  "targets",
);

const targetNames = ["preview", "editor"];
const scriptBase = "/scripting/x/";

function normalizeUrl(value) {
  if (typeof value !== "string" || !value.startsWith("./")) {
    return value;
  }

  return `${scriptBase}${value.slice(2)}`;
}

function normalizeRecord(record) {
  return Object.fromEntries(
    Object.entries(record).map(([key, value]) => [
      normalizeUrl(key),
      typeof value === "string" ? normalizeUrl(value) : value,
    ]),
  );
}

function normalizeImportMap(importMap) {
  const normalized = {
    ...importMap,
    imports: normalizeRecord(importMap.imports ?? {}),
    scopes: {},
  };

  for (const [scope, scopeImports] of Object.entries(importMap.scopes ?? {})) {
    normalized.scopes[normalizeUrl(scope)] = normalizeRecord(scopeImports);
  }

  return normalized;
}

for (const targetName of targetNames) {
  const importMapPath = path.join(targetRoot, targetName, "import-map.json");
  if (!fs.existsSync(importMapPath)) {
    continue;
  }

  const source = fs.readFileSync(importMapPath, "utf8");
  const importMap = JSON.parse(source);
  const normalized = normalizeImportMap(importMap);
  fs.writeFileSync(importMapPath, `${JSON.stringify(normalized)}\n`, "utf8");
  console.log(`Normalized Cocos ${targetName} import map: ${importMapPath}`);
}
