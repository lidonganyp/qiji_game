import {
  buildEconomySimulationInput,
  simulateEconomy,
  type EconomySimulationReport,
} from "../shared/domain/economy.js";
import { loadConfigRecords } from "./config-pub/load-records.js";

const requestedDays = process.argv
  .slice(2)
  .map(Number)
  .filter((value) => Number.isInteger(value) && value > 0);
const dayScenarios = requestedDays.length > 0 ? requestedDays : [7, 30];
const records = loadConfigRecords("config-data/json");
const reports = dayScenarios.map((days) =>
  simulateEconomy(buildEconomySimulationInput(records, { days })),
);

console.log(
  JSON.stringify({ status: resolveStatus(reports), reports: reports.map(toCliReport) }, null, 2),
);

if (reports.some((report) => report.status === "fail")) {
  process.exit(1);
}

function resolveStatus(
  reports: readonly EconomySimulationReport[],
): "pass" | "conditional_pass" | "fail" {
  if (reports.some((report) => report.status === "fail")) return "fail";
  if (reports.some((report) => report.status === "conditional_pass")) return "conditional_pass";
  return "pass";
}

function toCliReport(report: EconomySimulationReport) {
  return {
    status: report.status,
    days: report.days,
    configVersion: report.configVersion,
    summary: report.summary,
    finalStock: report.daily.at(-1)?.stock,
    warnings: report.daily.flatMap((day) =>
      day.warnings
        .filter((warning) => warning.level !== "green")
        .map((warning) => ({ day: day.day, ...warning })),
    ),
    assumptions: report.assumptions,
    recommendations: report.recommendations,
  };
}
