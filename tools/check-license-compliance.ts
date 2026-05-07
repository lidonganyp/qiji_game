import { init } from "license-checker-rseidelsohn";
import type { InitOpts, ModuleInfo, ModuleInfos } from "license-checker-rseidelsohn";

type LicenseLevel = "allowed" | "review" | "blocked";

interface LicenseFinding {
  packageName: string;
  licenses: string;
  level: LicenseLevel;
  reason: string;
  repository?: string;
}

const blockedPatterns: Array<[RegExp, string]> = [
  [
    /\bAGPL(?:-|\b)/i,
    "AGPL requires source distribution obligations that are not acceptable for commercial runtime without legal approval",
  ],
  [/\bGPL(?:-|\b)/i, "GPL is not allowed in commercial runtime without legal approval"],
  [/\bLGPL(?:-|\b)/i, "LGPL requires legal review before commercial distribution"],
  [/\bSSPL(?:-|\b)/i, "SSPL is not allowed for commercial runtime"],
  [/\bBUSL(?:-|\b)/i, "BUSL requires legal review and is blocked by default"],
  [/Commons Clause/i, "Commons Clause restricts commercial use"],
  [/PolyForm/i, "PolyForm licenses require legal review and are blocked by default"],
  [/Non[- ]?Commercial/i, "Non-commercial licenses are not acceptable for commercial sale"],
  [/\bUNLICENSED\b/i, "license is unlicensed or private"],
  [/\bUNKNOWN\b/i, "license could not be detected"],
];

const reviewPatterns: Array<[RegExp, string]> = [
  [/\bMPL(?:-|\b)/i, "MPL is commercial-compatible but carries file-level source obligations"],
  [/\bCDDL(?:-|\b)/i, "CDDL needs legal review before distribution"],
  [/\bEUPL(?:-|\b)/i, "EUPL needs legal review before distribution"],
  [/\bCC-BY(?:-|\b)/i, "Creative Commons attribution terms need asset/license notice review"],
  [/\bWTFPL\b/i, "WTFPL needs legal review before commercial use"],
];

const allowedLicenseFragments = [
  "0BSD",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "BSD-4-Clause",
  "CC0-1.0",
  "ISC",
  "MIT",
  "Unlicense",
  "Zlib",
];

const cwd = process.cwd();

const productionLicenses = await scanLicenses({
  start: cwd,
  production: true,
  color: false,
  json: true,
});
const allLicenses = await scanLicenses({ start: cwd, color: false, json: true });

const productionFindings = findLicenseIssues(productionLicenses, "production");
const developmentFindings = findLicenseIssues(allLicenses, "all").filter(
  (finding) =>
    !productionFindings.some(
      (productionFinding) => productionFinding.packageName === finding.packageName,
    ),
);

const reviewFindings = developmentFindings.filter((finding) => finding.level === "review");
const blockedDevFindings = developmentFindings.filter((finding) => finding.level === "blocked");

const report = {
  status: productionFindings.length === 0 ? "pass" : "fail",
  tool: "license-checker-rseidelsohn",
  policy: {
    production: "fail on unknown, copyleft, non-commercial, or legal-review licenses",
    development: "report review-only findings; production sale must not ship dev dependencies",
  },
  productionDependencyCount: countPublicPackages(productionLicenses),
  productionFindings,
  developmentReview: {
    reviewCount: reviewFindings.length,
    blockedCount: blockedDevFindings.length,
    findings: [...reviewFindings, ...blockedDevFindings].slice(0, 30),
  },
};

console.log(JSON.stringify(report, null, 2));

if (productionFindings.length > 0) {
  process.exitCode = 1;
}

function scanLicenses(options: InitOpts): Promise<ModuleInfos> {
  return new Promise((resolve, reject) => {
    init(options, (error, packages) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(packages ?? {});
    });
  });
}

function countPublicPackages(packages: ModuleInfos): number {
  return Object.values(packages).filter((info) => !info.private).length;
}

function findLicenseIssues(packages: ModuleInfos, scope: "production" | "all"): LicenseFinding[] {
  return Object.entries(packages)
    .filter(([, info]) => !info.private)
    .map(([packageName, info]) => toFinding(packageName, info, scope))
    .filter((finding): finding is LicenseFinding => finding !== null)
    .sort((a, b) => a.packageName.localeCompare(b.packageName));
}

function toFinding(
  packageName: string,
  info: ModuleInfo,
  scope: "production" | "all",
): LicenseFinding | null {
  const licenses = normalizeLicenses(info.licenses);
  const classification = classifyLicense(licenses);

  if (classification.level === "allowed") {
    return null;
  }

  if (scope === "production" && classification.level === "review") {
    return {
      packageName,
      licenses,
      level: "blocked",
      reason: classification.reason,
      repository: info.repository,
    };
  }

  return {
    packageName,
    licenses,
    level: classification.level,
    reason: classification.reason,
    repository: info.repository,
  };
}

function classifyLicense(licenses: string): { level: LicenseLevel; reason: string } {
  for (const [pattern, reason] of blockedPatterns) {
    if (pattern.test(licenses)) {
      return { level: "blocked", reason };
    }
  }

  for (const [pattern, reason] of reviewPatterns) {
    if (pattern.test(licenses)) {
      return { level: "review", reason };
    }
  }

  if (allowedLicenseFragments.some((fragment) => licenses.includes(fragment))) {
    return { level: "allowed", reason: "license is in the commercial-compatible allow list" };
  }

  return { level: "review", reason: "license is not in the explicit commercial allow list" };
}

function normalizeLicenses(licenses: ModuleInfo["licenses"]): string {
  if (Array.isArray(licenses)) {
    return licenses.join(" OR ").replace(/\*/g, "").trim();
  }

  return String(licenses ?? "UNKNOWN")
    .replace(/\*/g, "")
    .trim();
}
