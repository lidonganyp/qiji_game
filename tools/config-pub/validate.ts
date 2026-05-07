import { readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join, relative } from "node:path";

const require = createRequire(import.meta.url);
interface AjvValidateFunction {
  (data: unknown): boolean;
  errors?: unknown[] | null;
}

interface AjvLike {
  addFormat: (fmt: string, validate: unknown) => void;
  compile: (schema: object) => AjvValidateFunction;
  errorsText: (errors?: unknown[] | null, options?: { separator?: string }) => string;
}

const Ajv2020 = require("ajv/dist/2020.js").default as new (options: {
  allErrors: boolean;
  strict: boolean;
}) => AjvLike;
const addFormats = require("ajv-formats").default as (ajv: AjvLike) => void;

type ConfigRecord = Record<string, unknown> & { table?: string; id?: string };

interface LoadedRecord {
  file: string;
  index: number;
  record: ConfigRecord;
}

interface RefRule {
  table: string;
  field: string;
  targetTable: string;
  targetIdField: string;
}

const idFieldByTable: Record<string, string> = {
  class_config: "classId",
  skill_config: "skillId",
  rebirth_config: "rebirthLevel",
  equipment_tier_config: "tierId",
  refine_config: "refineLevel",
  drop_group_config: "dropGroupId",
  forge_stage_config: "stageId",
  forge_choice_config: "choiceId",
  equipment_build_config: "buildId",
  tide_trial_config: "trialId",
  creative_test_config: "creativeId",
  smith_order_config: "orderId",
  share_template_config: "templateId",
  shop_config: "productId",
  activity_config: "activityId",
  text_config: "textKey",
  error_code_config: "code",
  audio_asset_config: "audioKey",
  equipment_affix_config: "affixId",
  append_config: "appendLevel",
  inherit_config: "modeId",
  monster_config: "monsterId",
  dungeon_config: "dungeonId",
  season_config: "seasonId",
  red_dot_config: "entryKey",
  map_config: "mapId",
  npc_config: "npcId",
  elite_monster_config: "monsterId",
  world_boss_config: "bossId",
  dungeon_layer_config: "id",
  dungeon_reward_config: "id",
  boss_control_config: "id",
};

const refRules: RefRule[] = [
  {
    table: "class_config",
    field: "skillIds",
    targetTable: "skill_config",
    targetIdField: "skillId",
  },
  {
    table: "skill_config",
    field: "classId",
    targetTable: "class_config",
    targetIdField: "classId",
  },
  {
    table: "forge_stage_config",
    field: "dropGroupId",
    targetTable: "drop_group_config",
    targetIdField: "dropGroupId",
  },
  {
    table: "forge_stage_config",
    field: "bossId",
    targetTable: "monster_config",
    targetIdField: "monsterId",
  },
  {
    table: "forge_choice_config",
    field: "textKey",
    targetTable: "text_config",
    targetIdField: "textKey",
  },
  {
    table: "equipment_build_config",
    field: "buildNameKey",
    targetTable: "text_config",
    targetIdField: "textKey",
  },
  {
    table: "equipment_build_config",
    field: "shareTagKey",
    targetTable: "text_config",
    targetIdField: "textKey",
  },
  {
    table: "equipment_build_config",
    field: "requiredAffixes",
    targetTable: "equipment_affix_config",
    targetIdField: "affixId",
  },
  {
    table: "monster_config",
    field: "dropGroupId",
    targetTable: "drop_group_config",
    targetIdField: "dropGroupId",
  },
  {
    table: "dungeon_config",
    field: "rewardGroupId",
    targetTable: "drop_group_config",
    targetIdField: "dropGroupId",
  },
  {
    table: "activity_config",
    field: "textKey",
    targetTable: "text_config",
    targetIdField: "textKey",
  },
  {
    table: "share_template_config",
    field: "titleKey",
    targetTable: "text_config",
    targetIdField: "textKey",
  },
  {
    table: "share_template_config",
    field: "bodyTemplateKey",
    targetTable: "text_config",
    targetIdField: "textKey",
  },
  {
    table: "error_code_config",
    field: "messageKey",
    targetTable: "text_config",
    targetIdField: "textKey",
  },
];

const targetPath = process.argv[2] ?? "config-data/json";
const schemaPath = join(process.cwd(), "config-schemas", "core-config.schema.json");
const schema = JSON.parse(readFileSync(schemaPath, "utf8")) as object;
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);

const validate = ajv.compile(schema);
const jsonFiles = listJsonFiles(join(process.cwd(), targetPath));
const records = jsonFiles.flatMap(loadRecords);
const errors: string[] = [];

for (const loaded of records) {
  if (!validate(loaded.record)) {
    const detail = ajv.errorsText(validate.errors, { separator: "; " });
    errors.push(`${formatLocation(loaded)} schema failed: ${detail}`);
  }
}

errors.push(...checkDuplicateIds(records));
errors.push(...checkReferences(records));
errors.push(...checkSemanticRules(records));

if (errors.length > 0) {
  console.error("config validation failed:");
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

console.log(`config validation passed (${records.length} records in ${jsonFiles.length} files)`);

function listJsonFiles(path: string): string[] {
  const stat = statSync(path);
  if (stat.isFile()) {
    return path.endsWith(".json") ? [path] : [];
  }

  const files: string[] = [];
  for (const entry of readdirSync(path)) {
    files.push(...listJsonFiles(join(path, entry)));
  }

  return files;
}

function loadRecords(file: string): LoadedRecord[] {
  const payload = JSON.parse(readFileSync(file, "utf8")) as unknown;
  const values = normalizePayload(payload);

  return values.map((record, index) => ({
    file,
    index,
    record,
  }));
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

function checkDuplicateIds(records: LoadedRecord[]): string[] {
  const seen = new Map<string, LoadedRecord>();
  const duplicateErrors: string[] = [];

  for (const loaded of records) {
    const key = recordKey(loaded.record);
    if (!key) {
      continue;
    }

    const existing = seen.get(key);
    if (existing) {
      duplicateErrors.push(
        `${formatLocation(loaded)} duplicates ${key} from ${formatLocation(existing)}`,
      );
    } else {
      seen.set(key, loaded);
    }
  }

  return duplicateErrors;
}

function checkReferences(records: LoadedRecord[]): string[] {
  const indexes = buildIndexes(records);
  const referenceErrors: string[] = [];

  for (const loaded of records) {
    const table = loaded.record.table;
    if (typeof table !== "string") {
      continue;
    }

    for (const rule of refRules.filter((item) => item.table === table)) {
      const values = normalizeRefValues(loaded.record[rule.field]);
      const targetSet = indexes.get(`${rule.targetTable}:${rule.targetIdField}`);

      for (const value of values) {
        if (!targetSet?.has(value)) {
          referenceErrors.push(
            `${formatLocation(loaded)} missing ${rule.field} reference ${value} in ${rule.targetTable}.${rule.targetIdField}`,
          );
        }
      }
    }
  }

  return referenceErrors;
}

function checkSemanticRules(records: LoadedRecord[]): string[] {
  const semanticErrors: string[] = [];

  for (const loaded of records) {
    if (loaded.record.table === "drop_group_config") {
      semanticErrors.push(...checkDropGroupRules(loaded));
    }

    if (loaded.record.table === "shop_config") {
      semanticErrors.push(...checkShopRules(loaded));
    }
  }

  return semanticErrors;
}

function checkDropGroupRules(loaded: LoadedRecord): string[] {
  const entries = loaded.record.entries;
  if (!Array.isArray(entries)) {
    return [];
  }

  const errors: string[] = [];
  entries.forEach((entry, index) => {
    if (!isObject(entry)) {
      return;
    }

    const minAmount = entry.minAmount;
    const maxAmount = entry.maxAmount;
    if (typeof minAmount === "number" && typeof maxAmount === "number" && maxAmount < minAmount) {
      errors.push(
        `${formatLocation(loaded)} entries[${index}] maxAmount ${maxAmount} is lower than minAmount ${minAmount}`,
      );
    }
  });

  return errors;
}

function checkShopRules(loaded: LoadedRecord): string[] {
  const errors: string[] = [];
  const payType = loaded.record.payType;
  const currencyType = loaded.record.currencyType;
  const price = loaded.record.price;

  if (payType === "iap" && currencyType !== "cny") {
    errors.push(`${formatLocation(loaded)} iap shop_config must use cny currencyType`);
  }

  if (payType === "free" && price !== 0) {
    errors.push(`${formatLocation(loaded)} free shop_config must use price 0`);
  }

  return errors;
}

function buildIndexes(records: LoadedRecord[]): Map<string, Set<string>> {
  const indexes = new Map<string, Set<string>>();

  for (const loaded of records) {
    const table = loaded.record.table;
    if (typeof table !== "string") {
      continue;
    }

    const idField = idFieldByTable[table];
    const value = idField ? loaded.record[idField] : loaded.record.id;
    if (typeof value !== "string" && typeof value !== "number") {
      continue;
    }

    const key = `${table}:${idField}`;
    const existing = indexes.get(key) ?? new Set<string>();
    existing.add(String(value));
    indexes.set(key, existing);
  }

  return indexes;
}

function normalizeRefValues(value: unknown): string[] {
  if (typeof value === "string" || typeof value === "number") {
    return [String(value)];
  }

  if (Array.isArray(value)) {
    return value
      .filter(
        (item): item is string | number => typeof item === "string" || typeof item === "number",
      )
      .map(String);
  }

  return [];
}

function recordKey(record: ConfigRecord): string | undefined {
  if (typeof record.table !== "string") {
    return undefined;
  }

  const idField = idFieldByTable[record.table];
  const value = idField ? record[idField] : record.id;
  if (typeof value !== "string" && typeof value !== "number") {
    return undefined;
  }

  return `${record.table}:${String(value)}`;
}

function formatLocation(loaded: LoadedRecord): string {
  return `${relative(process.cwd(), loaded.file)}[${loaded.index}]`;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
