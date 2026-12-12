import { CITIES } from './cities.mjs';

// Public releases and the local-storage schema are independent.
export const RELEASE = 3;
const HISTORIC_ERA_COUNT = 6;
export const ERA_COUNT = RELEASE >= 3 ? 7 : HISTORIC_ERA_COUNT;
export const DIFFICULTIES = Object.freeze(['easy', 'normal', 'hard']);
export const PROGRESS_PREFIX = 'ramparts-campaign-v3:';
export const V2_PROGRESS_PREFIX = 'ramparts-campaign-v2:';
export const LEGACY_PROGRESS_KEY = 'ramparts-cleared';

const cityIds = CITIES.map(city => city.id);
export const STAGE_ORDER = Object.freeze(
  Array.from({length: ERA_COUNT}, (_, era) =>
    cityIds.map(cityId => Object.freeze({cityId, era}))
  ).flat()
);
const isEra = era => Number.isInteger(era) && era >= 0 && era < ERA_COUNT;
const isStage = (cityId, era) => cityIds.includes(cityId) && isEra(era);
const stageIndex = (cityId, era) => era * cityIds.length + cityIds.indexOf(cityId);
const stageKey = (cityId, era) => cityId + ':' + era;
const resultKey = (cityId, era, mode) => stageKey(cityId, era) + ':' + mode;

export function getNextStageInOrder(cityId, era) {
  return isStage(cityId, era) ? STAGE_ORDER[stageIndex(cityId, era) + 1] ?? null : null;
}

// Each reward is usable in the immediately following mission. Transition
// rewards at Beijing introduce a building for the opening of the next era.
const requirements = {
  archer:    { cityId: null,      era: null, minEra: 0 },
  barracks:  { cityId: null,      era: null, minEra: 0 },
  artillery: { cityId: 'jinzhou', era: 0,    minEra: 0 },
  fire:      { cityId: 'xian',    era: 0,    minEra: 0 },
  drum:      { cityId: 'beijing', era: 0,    minEra: 1 },
  stable:    { cityId: 'xian',    era: 1,    minEra: 1 },
  ballista:  { cityId: 'beijing', era: 1,    minEra: 2 },
  frost:     { cityId: 'chengdu', era: 2,    minEra: 0 },
  infirmary: { cityId: 'nanjing', era: 2,    minEra: 0 },
  volley:    { cityId: 'hangzhou',era: 3,    minEra: 1 },
  mint:      { cityId: 'xian',    era: 4,    minEra: 1 },
  beacon:    { cityId: 'jinzhou', era: 5,    minEra: 0 },
};

if (RELEASE >= 3) Object.assign(requirements, {
  repeater: { cityId: 'xian',    era: 3, minEra: 3 },
  tempest:  { cityId: 'chengdu', era: 4, minEra: 4 },
  drone:    { cityId: 'xian',    era: 5, minEra: 5 },
  laser:    { cityId: 'beijing', era: 5, minEra: 6 },
  pulse:    { cityId: 'jinzhou', era: 6, minEra: 6 },
  gravity:  { cityId: 'chengdu', era: 6, minEra: 6 },
});
export const BLUEPRINT_COUNT = Object.keys(requirements).length;

// Old saves earn these once from old victories only. A win played today must
// never open the former city-first route or grant its former blueprint.
const v2Rewards = {
  artillery: ['jinzhou', 0], ballista: ['jinzhou', 1], fire: ['jinzhou', 2],
  drum: ['jinzhou', 3], stable: ['jinzhou', 4], mint: ['jinzhou', 5],
  frost: ['xian', 0], volley: ['xian', 3], infirmary: ['chengdu', 2], beacon: ['nanjing', 0],
};

export function getBlueprintRequirement(type) {
  return Object.hasOwn(requirements, type) ? { ...requirements[type] } : null;
}

export function getStageRewards(cityId, era) {
  if (!isStage(cityId, era)) return [];
  return Object.keys(requirements).filter(type =>
    requirements[type].cityId === cityId && requirements[type].era === era
  );
}

const dictionary = () => Object.create(null);
const validLives = lives => Number.isInteger(lives) && lives >= 1 && lives <= 15;
const validRunId = id => typeof id === 'string' && /^[a-zA-Z0-9_.:-]{1,120}$/.test(id);

export function createProgress() {
  return { version: 3, legacyCities: [], priorVictories: dictionary(), victories: dictionary() };
}

function oldResults(p, city, era) {
  if (era >= HISTORIC_ERA_COUNT) return undefined;
  const scores = p?.version === 2 ? p.victories : p?.priorVictories;
  return scores?.[stageKey(city, era)];
}

function newResults(p, city, era, mode) {
  return p?.victories?.[resultKey(city, era, mode)];
}

function addRun(destination, key, id, lives) {
  const runs = destination[key] ??= dictionary();
  runs[id] = Math.max(runs[id] ?? 0, lives);
}

function combineRuns(...sources) {
  const combined = dictionary();
  for (const runs of sources) {
    for (const [id, lives] of Object.entries(runs ?? {})) {
      if (validRunId(id) && validLives(lives)) combined[id] = Math.max(combined[id] ?? 0, lives);
    }
  }
  return combined;
}

function stats(victories, bestLives) {
  const stars = bestLives === 15 ? 3 : bestLives >= 8 ? 2 : bestLives > 0 ? 1 : 0;
  return Object.freeze({cleared: victories > 0, victories, bestLives, stars});
}

const noScore = stats(0, 0);
const noModes = Object.freeze(Object.fromEntries(DIFFICULTIES.map(mode => [mode, noScore])));
const summaries = new WeakMap();

function campaignSummary(p) {
  const cached = p && summaries.get(p);
  if (cached) return cached;
  const oldWins = new Set();
  const records = STAGE_ORDER.map(({cityId, era}) => {
    const key = stageKey(cityId, era);
    const legacy = era < HISTORIC_ERA_COUNT && Array.isArray(p?.legacyCities) && p.legacyCities.includes(cityId);
    const v2Runs = combineRuns(oldResults(p, cityId, era));
    if (legacy || Object.keys(v2Runs).length) oldWins.add(key);
    const byDifficulty = {};
    let count = 0, best = 0;
    for (const mode of DIFFICULTIES) {
      // Old scored runs used the single standard ruleset. Unscored city
      // badges open replays but carry no invented stars on any difficulty.
      const runs = combineRuns(mode === 'normal' ? v2Runs : null, newResults(p, cityId, era, mode));
      const lives = Object.values(runs);
      const record = lives.length ? stats(lives.length, lives.reduce((a, b) => Math.max(a, b), 0)) : noScore;
      byDifficulty[mode] = record;
      count += record.victories;
      best = Math.max(best, record.bestLives);
    }
    return {legacy, cleared: legacy || count > 0, overall: stats(count, best), byDifficulty: Object.freeze(byDifficulty)};
  });
  const firstMissing = records.findIndex(record => !record.cleared);
  const summary = {records, oldWins, firstMissing};
  if (p && typeof p === 'object') summaries.set(p, summary);
  return summary;
}

function previouslyOpen(oldWins, cityId, era) {
  if (era >= HISTORIC_ERA_COUNT) return false;
  if (era > 0) return oldWins.has(stageKey(cityId, era - 1));
  const i = cityIds.indexOf(cityId);
  return i > 0 && oldWins.has(stageKey(cityIds[i - 1], HISTORIC_ERA_COUNT - 1));
}

export function isStageUnlocked(progress, cityId, era) {
  if (!isStage(cityId, era)) return false;
  const {records, oldWins, firstMissing} = campaignSummary(progress);
  const index = stageIndex(cityId, era);
  return records[index].cleared || index === firstMissing || previouslyOpen(oldWins, cityId, era);
}

export function getStageProgress(progress, cityId, era, difficulty) {
  const valid = isStage(cityId, era);
  const {records, firstMissing} = campaignSummary(progress);
  const index = valid ? stageIndex(cityId, era) : -1;
  const record = records[index];
  const modes = record?.byDifficulty ?? noModes;
  const score = difficulty === undefined ? record?.overall ?? noScore
    : DIFFICULTIES.includes(difficulty) ? modes[difficulty] : noScore;
  const previous = index > 0 ? STAGE_ORDER[index - 1] : null;
  return {
    cityId, era, unlocked: isStageUnlocked(progress, cityId, era), cleared: record?.cleared ?? false,
    legacy: record?.legacy ?? false,
    prerequisite: firstMissing >= 0 && firstMissing < index ? STAGE_ORDER[firstMissing] : previous,
    prerequisites: index > 0 ? STAGE_ORDER.slice(0, index) : [],
    victories: score.victories, bestLives: score.bestLives, stars: score.stars,
    difficultyCleared: score.cleared, byDifficulty: modes,
  };
}

export function getNextStage(progress) {
  return STAGE_ORDER[campaignSummary(progress).firstMissing] ?? null;
}

export function getUnlockedBlueprints(progress) {
  const {records, oldWins} = campaignSummary(progress);
  return Object.keys(requirements).filter(type => {
    const r = requirements[type];
    return r.cityId === null || records[stageIndex(r.cityId, r.era)].cleared || Boolean(v2Rewards[type] && oldWins.has(stageKey(...v2Rewards[type])));
  });
}

export function getAvailableBlueprints(progress, era) {
  if (!isEra(era)) return [];
  return getUnlockedBlueprints(progress).filter(type => requirements[type].minEra <= era);
}

export function createRunId() {
  return globalThis.crypto?.randomUUID?.()
    ?? Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
}

export function recordVictory(progress, cityId, era, lives, runId = createRunId(), difficulty = 'normal') {
  if (!isStageUnlocked(progress, cityId, era) || !validLives(lives) || !validRunId(runId)
      || !DIFFICULTIES.includes(difficulty)) return progress;
  const existing = newResults(progress, cityId, era, difficulty);
  if ((existing?.[runId] ?? 0) >= lives
      || (difficulty === 'normal' && (oldResults(progress, cityId, era)?.[runId] ?? 0) >= lives)) return progress;
  const p = progress?.version === 3 ? progress : mergeProgress(progress);
  const key = resultKey(cityId, era, difficulty);
  const out = {...p, victories: Object.assign(dictionary(), p.victories)};
  out.victories[key] = Object.assign(dictionary(), existing);
  addRun(out.victories, key, runId, lives);
  return out;
}

export function mergeProgress(...sources) {
  const out = createProgress();
  out.legacyCities = cityIds.filter(id => sources.some(p => Array.isArray(p?.legacyCities) && p.legacyCities.includes(id)));
  for (const {cityId, era} of STAGE_ORDER) {
    const old = combineRuns(...sources.map(p => oldResults(p, cityId, era)));
    if (Object.keys(old).length) out.priorVictories[stageKey(cityId, era)] = old;
    for (const mode of DIFFICULTIES) {
      const runs = combineRuns(...sources.map(p => newResults(p, cityId, era, mode)));
      if (Object.keys(runs).length) out.victories[resultKey(cityId, era, mode)] = runs;
    }
  }
  return out;
}

export function isProgressStorageKey(key) {
  return key === null || key === LEGACY_PROGRESS_KEY ||
    (typeof key === 'string' && (key.startsWith(PROGRESS_PREFIX) || key.startsWith(V2_PROGRESS_PREFIX)));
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
  } catch { /* Isolate unreadable old saves from the independent stage records. */ }
  try {
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (!key || key === LEGACY_PROGRESS_KEY || !isProgressStorageKey(key) || storage.getItem(key) !== '1') continue;
      const oldFormat = key.startsWith(V2_PROGRESS_PREFIX);
      const parts = key.slice((oldFormat ? V2_PROGRESS_PREFIX : PROGRESS_PREFIX).length).split('/');
      const [kind, city, eraText] = parts;
      if (kind === 'legacy' && parts.length === 2 && cityIds.includes(city)) legacy.add(city);
      const historic = (oldFormat && kind === 'win') || (!oldFormat && kind === 'import');
      if (historic ? parts.length !== 5 : oldFormat || kind !== 'win' || parts.length !== 6) continue;
      const mode = historic ? 'normal' : parts[3];
      const id = parts.at(-2), lifeText = parts.at(-1), lives = Number(lifeText), era = Number(eraText);
      if (!DIFFICULTIES.includes(mode) || !validRunId(id) || !validLives(lives) || String(lives) !== lifeText
          || !isStage(city, era) || String(era) !== eraText) continue;
      if (historic && era >= HISTORIC_ERA_COUNT) continue;
      if (historic) addRun(out.priorVictories, stageKey(city, era), id, lives);
      else addRun(out.victories, resultKey(city, era, mode), id, lives);
    }
  } catch { /* Retain the records read before storage became unavailable. */ }
  out.legacyCities = cityIds.filter(id => legacy.has(id));
  return out;
}

export function saveProgress(progress, storage = browserStorage()) {
  const merged = mergeProgress(loadProgress(storage), progress);
  if (!storage) return merged;
  function write(parts) {
    const key = PROGRESS_PREFIX + parts.join('/');
    if (storage.getItem(key) !== '1') storage.setItem(key, '1');
  }
  // Independent immutable keys preserve simultaneous wins on multiple tabs.
  // Tag imported scores so their original access and rewards survive even if
  // another app version later removes the v2 storage entries.
  try {
    for (const id of merged.legacyCities) write(['legacy', id]);
    for (const {cityId, era} of STAGE_ORDER) {
      for (const [id, lives] of Object.entries(oldResults(merged, cityId, era) ?? {})) {
        write(['import', cityId, era, id, lives]);
      }
      for (const mode of DIFFICULTIES) {
        for (const [id, lives] of Object.entries(newResults(merged, cityId, era, mode) ?? {})) {
          write(['win', cityId, era, mode, id, lives]);
        }
      }
    }
  } catch { /* In-memory progress remains usable when storage is full. */ }
  return merged;
}
