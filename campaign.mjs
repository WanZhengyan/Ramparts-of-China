import { CITIES } from './cities.mjs';

export const ERA_COUNT = 6;
export const PROGRESS_PREFIX = 'ramparts-campaign-v2:';
export const LEGACY_PROGRESS_KEY = 'ramparts-cleared';

const cityIds = CITIES.map(city => city.id);
const stages = cityIds.flatMap(cityId =>
  Array.from({ length: ERA_COUNT }, (_, era) => ({ cityId, era }))
);
const isEra = era => Number.isInteger(era) && era >= 0 && era < ERA_COUNT;
const isStage = (cityId, era) => cityIds.includes(cityId) && isEra(era);
const stageKey = (cityId, era) => cityId + ':' + era;

// A blueprint stays in the player's collection. Its field version still needs
// a settlement of the appropriate era each time the player enters a new city.
const requirements = {
  archer:    { cityId: null,      era: null, minEra: 0 },
  barracks:  { cityId: null,      era: null, minEra: 0 },
  artillery: { cityId: 'jinzhou', era: 0,    minEra: 1 },
  ballista:  { cityId: 'jinzhou', era: 1,    minEra: 2 },
  fire:      { cityId: 'jinzhou', era: 2,    minEra: 0 },
  drum:      { cityId: 'jinzhou', era: 3,    minEra: 1 },
  stable:    { cityId: 'jinzhou', era: 4,    minEra: 1 },
  mint:      { cityId: 'jinzhou', era: 5,    minEra: 1 },
  frost:     { cityId: 'xian',    era: 0,    minEra: 0 },
  volley:    { cityId: 'xian',    era: 3,    minEra: 1 },
  infirmary: { cityId: 'chengdu', era: 2,    minEra: 0 },
  beacon:    { cityId: 'nanjing', era: 0,    minEra: 0 },
};

export function getBlueprintRequirement(type) {
  return Object.hasOwn(requirements, type) ? { ...requirements[type] } : null;
}

export function getStageRewards(cityId, era) {
  if (!isStage(cityId, era)) return [];
  return Object.keys(requirements).filter(type => {
    const reward = requirements[type];
    return reward.cityId === cityId && reward.era === era;
  });
}

export function createProgress() {
  return { version: 2, legacyCities: [], victories: Object.create(null) };
}

function imported(progress, cityId) {
  return Array.isArray(progress?.legacyCities) && progress.legacyCities.includes(cityId);
}

function results(progress, cityId, era) {
  return progress?.victories?.[stageKey(cityId, era)];
}

function cleared(progress, cityId, era) {
  return imported(progress, cityId) || Object.keys(results(progress, cityId, era) ?? {}).length > 0;
}

function prerequisite(cityId, era) {
  if (era > 0) return { cityId, era: era - 1 };
  const i = cityIds.indexOf(cityId);
  return i > 0 ? { cityId: cityIds[i - 1], era: ERA_COUNT - 1 } : null;
}

export function isStageUnlocked(progress, cityId, era) {
  if (!isStage(cityId, era)) return false;
  if (cleared(progress, cityId, era)) return true;
  const previous = prerequisite(cityId, era);
  return !previous || cleared(progress, previous.cityId, previous.era);
}

export function getStageProgress(progress, cityId, era) {
  const valid = isStage(cityId, era);
  const lives = valid ? Object.values(results(progress, cityId, era) ?? {}) : [];
  const bestLives = lives.reduce((best, n) => Math.max(best, n), 0);
  return {
    cityId, era, unlocked: isStageUnlocked(progress, cityId, era),
    cleared: valid && cleared(progress, cityId, era),
    legacy: valid && imported(progress, cityId),
    prerequisite: valid ? prerequisite(cityId, era) : null,
    victories: lives.length, bestLives,
    stars: bestLives >= 15 ? 3 : bestLives >= 8 ? 2 : bestLives > 0 ? 1 : 0,
  };
}

export function getNextStage(progress) {
  const next = stages.find(s => !cleared(progress, s.cityId, s.era)
    && isStageUnlocked(progress, s.cityId, s.era));
  return next ? { ...next } : null;
}

export function getUnlockedBlueprints(progress) {
  return Object.keys(requirements).filter(type => {
    const r = requirements[type];
    return r.cityId === null || cleared(progress, r.cityId, r.era);
  });
}

export function getAvailableBlueprints(progress, era) {
  if (!isEra(era)) return [];
  return getUnlockedBlueprints(progress).filter(type => requirements[type].minEra <= era);
}

const validLives = lives => Number.isInteger(lives) && lives >= 1 && lives <= 15;
const validRunId = id => typeof id === 'string' && /^[a-zA-Z0-9_.:-]{1,120}$/.test(id);

export function createRunId() {
  return globalThis.crypto?.randomUUID?.()
    ?? Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
}

function addResult(progress, cityId, era, lives, runId) {
  const key = stageKey(cityId, era);
  const runs = progress.victories[key] ??= Object.create(null);
  runs[runId] = Math.max(runs[runId] ?? 0, lives);
}

export function recordVictory(progress, cityId, era, lives, runId = createRunId()) {
  if (!isStageUnlocked(progress, cityId, era) || !validLives(lives) || !validRunId(runId)) return progress;
  const existing = results(progress, cityId, era);
  if (existing && existing[runId] >= lives) return progress;
  const out = { ...progress, victories: Object.assign(Object.create(null), progress.victories) };
  const key = stageKey(cityId, era);
  out.victories[key] = Object.assign(Object.create(null), existing);
  addResult(out, cityId, era, lives, runId);
  return out;
}

export function mergeProgress(...sources) {
  const out = createProgress();
  out.legacyCities = cityIds.filter(cityId => sources.some(p => imported(p, cityId)));
  for (const { cityId, era } of stages) {
    for (const p of sources) {
      for (const [id, lives] of Object.entries(results(p, cityId, era) ?? {})) {
        if (validRunId(id) && validLives(lives)) addResult(out, cityId, era, lives, id);
      }
    }
  }
  return out;
}

function browserStorage() {
  try { return globalThis.localStorage; } catch { return null; }
}

export function loadProgress(storage = browserStorage()) {
  const out = createProgress();
  if (!storage) return out;
  const legacy = new Set();
  try {
    const old = JSON.parse(storage.getItem(LEGACY_PROGRESS_KEY));
    if (Array.isArray(old)) for (const id of old) if (cityIds.includes(id)) legacy.add(id);
  } catch { /* An unreadable legacy save does not hide new results. */ }
  try {
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (!key?.startsWith(PROGRESS_PREFIX) || storage.getItem(key) !== '1') continue;
      const parts = key.slice(PROGRESS_PREFIX.length).split('/');
      const [kind, cityId, eraText, id, lifeText] = parts;
      if (kind === 'legacy' && parts.length === 2 && cityIds.includes(cityId)) legacy.add(cityId);
      if (kind !== 'win' || parts.length !== 5) continue;
      const era = Number(eraText), lives = Number(lifeText);
      if (String(era) !== eraText || String(lives) !== lifeText) continue;
      if (isStage(cityId, era) && validRunId(id) && validLives(lives)) addResult(out, cityId, era, lives, id);
    }
  } catch { /* Retain all readable results even in storage-restricted contexts. */ }
  out.legacyCities = cityIds.filter(id => legacy.has(id));
  return out;
}

export function saveProgress(progress, storage = browserStorage()) {
  const previous = loadProgress(storage);
  const merged = mergeProgress(previous, progress);
  if (!storage) return merged;
  // Every attempt owns its own immutable key. Two tabs saving at once cannot
  // overwrite one another's clears, and retries of an attempt are idempotent.
  try {
    for (const id of merged.legacyCities) {
      const key = PROGRESS_PREFIX + 'legacy/' + id;
      if (storage.getItem(key) !== '1') storage.setItem(key, '1');
    }
    for (const { cityId, era } of stages) {
      const items = results(merged, cityId, era) ?? {};
      const saved = results(previous, cityId, era) ?? {};
      for (const [id, lives] of Object.entries(items)) {
        if (Object.hasOwn(saved, id) && saved[id] >= lives) continue;
        const key = PROGRESS_PREFIX + ['win', cityId, era, id, lives].join('/');
        storage.setItem(key, '1');
      }
    }
  } catch { /* Keep the in-memory campaign playable when storage is full. */ }
  return merged;
}
