import type { ApiRequestMeta } from "./api.types.js";
import type { ElementType } from "./element.types.js";
import type { EquipmentQuality } from "./asset.types.js";

export type MapId = "M01" | "M02" | "M03" | "M04" | "M05" | "M06" | "M07";

export type MonsterElement = ElementType | "none";

export type MonsterType = "normal" | "elite" | "world_boss" | "dungeon_boss" | "activity_boss" | "guild_boss";

export type BossCategory = "elite" | "world_boss" | "dungeon_boss" | "activity_boss" | "guild_boss";

export interface MapConfig {
  mapId: MapId;
  name: string;
  unlockCondition: { rebirth?: number; level?: number };
  backgroundColor: string;
  description: string;
  mainOutput: string[];
}

export interface MonsterStats {
  hp: number;
  atk: number;
  matk: number;
  def: number;
  mdef: number;
}

export interface MonsterDropRates {
  whiteRate: number;
  greenRate: number;
  blueRate: number;
  purpleRate: number;
  orangeRate: number;
}

export interface NormalMonster {
  monsterId: string;
  name: string;
  level: number;
  stats: MonsterStats;
  exp: number;
  gold: number;
  dropRates: MonsterDropRates;
  mapId: MapId;
}

export interface EliteMonster {
  monsterId: string;
  name: string;
  levelRange: [number, number];
  appearanceDesc: string;
  statTraits: string;
  skillMechanic: string;
  skillName: string;
  skillDesc: string;
  respawnMinutes: number;
  mapId: MapId;
  keyDrops: string[];
  elementWeakness?: MonsterElement;
  elementResist?: MonsterElement;
}

export interface WorldBoss {
  bossId: string;
  name: string;
  level: number;
  maxHp: number;
  appearanceDesc: string;
  statTraits: string;
  elementWeakness?: MonsterElement;
  elementResist?: MonsterElement;
  phases: BossPhase[];
  spawnSchedule: { daysOfWeek?: number[]; times: string[] };
  surviveMinutes: number;
  dropSystem: BossDropSystem;
}

export interface BossPhase {
  hpPercent: number;
  skillName: string;
  skillDesc: string;
}

export interface BossDropSystem {
  participationRewards: string[];
  rankRewards: { topN: number; bonusDropRate: number; bonusItems: string[] }[];
  lastHitRewards: string[];
}

export interface DungeonBoss {
  bossId: string;
  name: string;
  dungeonType: string;
  mechanicHighlight: string;
  keyDrops: string[];
}

export interface ActivityBoss {
  bossId: string;
  name: string;
  activityType: string;
  mechanicHighlight: string;
  keyDrops: string[];
}

export interface BossControlResist {
  bossType: BossCategory;
  controlDurationReduction: number;
  hasEnrageTimer: boolean;
  enrageDamageMultiplier: number;
}

export interface NpcConfig {
  npcId: string;
  name: string;
  function: string;
  maps: MapId[];
  unlockCondition: { rebirth?: number; level?: number; firstCharge?: boolean };
  dialogue: string;
}

export interface MapSwitchRequest {
  meta: ApiRequestMeta;
  targetMapId: MapId;
}

export interface MapSwitchResponse {
  mapId: MapId;
  mapName: string;
  backgroundColor: string;
  mainOutput: string[];
  npcs: string[];
  activeBossTimers: { bossId: string; remainSeconds: number }[];
}

export interface MonsterEncounterRequest {
  meta: ApiRequestMeta;
  mapId: MapId;
}

export interface MonsterEncounterResponse {
  monsters: NormalMonster[];
  eliteSpawned: { monsterId: string; remainSeconds: number }[];
}
