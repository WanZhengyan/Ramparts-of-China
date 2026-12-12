/** Campaign tuning measured against the game engine. See docs/balance.md for the replay command. */
const cities = ['jinzhou', 'xian', 'chengdu', 'hangzhou', 'nanjing', 'beijing'];

// Terrain and arrival density interact: these route reference values were measured on
// the 36 geometries with scripts/balance/layout-probes.mjs, in era-major order.
const layoutHealth = [
  0.28, 0.85, 0.58, 1, 0.75, 1.2,
  1, 0.75, 1.2, 0.75, 0.66, 0.75,
  0.85, 0.75, 0.85, 0.58, 0.58, 0.66,
  0.75, 0.58, 0.75, 0.66, 0.75, 0.66,
  0.66, 0.66, 0.75, 0.58, 0.58, 0.58,
  0.58, 0.45, 0.51, 0.4, 0.45, 0.32,
];

export const NEUTRAL_BALANCE = Object.freeze({
  routeContrast: 0, health: 1, cityHealth: 1, eraHealth: 1, finaleHealth: 1,
  xianHealth: 1, chengduHealth: 1, hangzhouHealth: 1, nanjingHealth: 1,
  speed: 1, lateSpeed: 1, spacing: 1, lateSpacing: 1,
  reward: 1, lateReward: 1, funds: 1, lateFunds: 1, damage: 1,
});

// Generated from the selected replayable release in docs/balance-history-101-200.json.
export const ACTIVE_BALANCE = Object.freeze({
  "routeContrast": 0.95,
  "health": 0.47079,
  "cityHealth": 1.12,
  "eraHealth": 1.13745,
  "finaleHealth": 1,
  "xianHealth": 1,
  "chengduHealth": 1.19162,
  "hangzhouHealth": 1.14466,
  "nanjingHealth": 1,
  "speed": 1.00005,
  "lateSpeed": 1,
  "spacing": 1.04,
  "lateSpacing": 1,
  "reward": 4,
  "lateReward": 1,
  "funds": 1.7,
  "lateFunds": 1.95,
  "damage": 1
});

export function stageTuning(profile, cityId, eraIndex) {
  const c = Math.max(0, cities.indexOf(cityId)) / 5;
  const e = Math.max(0, Math.min(5, eraIndex)) / 5;
  const route = layoutHealth[eraIndex*6+Math.max(0,cities.indexOf(cityId))] ?? .5;
  const depth = (c + e) / 2;
  return {
    healthScale: profile.health * (route/.5) ** (profile.routeContrast ?? 0) * (profile[cityId+'Health'] ?? 1) * profile.cityHealth ** c * profile.eraHealth ** e * profile.finaleHealth ** (c * e),
    speedScale: profile.speed * profile.lateSpeed ** depth,
    spacingScale: profile.spacing * profile.lateSpacing ** depth,
    rewardScale: profile.reward * profile.lateReward ** depth,
    goldScale: profile.funds * profile.lateFunds ** depth,
    damageScale: profile.damage,
  };
}
