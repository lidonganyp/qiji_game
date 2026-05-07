export function hashSeed(input: string): number {
  let hash = 2166136261;

  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0;
}

export function deterministicUnit(seed: string): number {
  return hashSeed(seed) / 0x100000000;
}

export interface WeightedEntry {
  weight: number;
}

export function pickWeightedIndex<T extends WeightedEntry>(
  entries: readonly T[],
  seed: string,
): number {
  if (entries.length === 0) {
    throw new Error("weighted entries must not be empty");
  }

  const totalWeight = entries.reduce((sum, entry) => {
    if (entry.weight <= 0) {
      throw new Error("weighted entry weight must be positive");
    }

    return sum + entry.weight;
  }, 0);

  let cursor = deterministicUnit(seed) * totalWeight;

  for (let index = 0; index < entries.length; index += 1) {
    cursor -= entries[index].weight;
    if (cursor < 0) {
      return index;
    }
  }

  return entries.length - 1;
}
