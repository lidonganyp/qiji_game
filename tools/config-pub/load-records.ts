import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import type { ConfigRecord } from "../../shared/types/config.types.js";

export function loadConfigRecords(path: string): ConfigRecord[] {
  return listJsonFiles(path).flatMap((file) =>
    normalizePayload(JSON.parse(readFileSync(file, "utf8"))),
  );
}

function listJsonFiles(path: string): string[] {
  const stat = statSync(path);
  if (stat.isFile()) {
    return path.endsWith(".json") ? [path] : [];
  }

  return readdirSync(path).flatMap((entry) => listJsonFiles(join(path, entry)));
}

function normalizePayload(payload: unknown): ConfigRecord[] {
  if (Array.isArray(payload)) {
    return payload as ConfigRecord[];
  }

  if (isObject(payload) && Array.isArray(payload.records)) {
    return payload.records as ConfigRecord[];
  }

  if (isObject(payload)) {
    return [payload as ConfigRecord];
  }

  throw new Error("config JSON must be an object, an array, or { records: [] }");
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
