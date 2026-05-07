import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = join(process.cwd(), "shared", "domain");
const forbidden = [
  { pattern: /\bfrom\s+["']cc["']/, label: "Cocos import" },
  { pattern: /\bfrom\s+["']wx["']/, label: "wx import" },
  { pattern: /\bwx\./, label: "wx global usage" },
  { pattern: /\bwx\.cloud\b/, label: "cloud SDK usage" },
  { pattern: /\blocalStorage\b/, label: "localStorage usage" },
  { pattern: /\bMath\.random\s*\(/, label: "implicit random usage" },
  { pattern: /\bDate\.now\s*\(/, label: "implicit time usage" },
];

const files = listTypeScriptFiles(root);
const failures: string[] = [];

for (const file of files) {
  const content = readFileSync(file, "utf8");
  for (const rule of forbidden) {
    if (rule.pattern.test(content)) {
      failures.push(`${relative(process.cwd(), file)}: ${rule.label}`);
    }
  }
}

if (failures.length > 0) {
  console.error("shared/domain purity check failed:");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(`shared/domain purity check passed (${files.length} files)`);

function listTypeScriptFiles(directory: string): string[] {
  const entries = readdirSync(directory);
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = join(directory, entry);
    const stat = statSync(fullPath);

    if (stat.isDirectory()) {
      files.push(...listTypeScriptFiles(fullPath));
    } else if (entry.endsWith(".ts")) {
      files.push(fullPath);
    }
  }

  return files;
}
