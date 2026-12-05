/** Campaign tuning measured against the game engine. See docs/balance.md for the replay command. */
const cities = ['jinzhou', 'xian', 'chengdu', 'hangzhou', 'nanjing', 'beijing'];

export const NEUTRAL_BALANCE = Object.freeze({
  health: 1, cityHealth: 1, eraHealth: 1, finaleHealth: 1,
  xianHealth: 1, chengduHealth: 1, hangzhouHealth: 1, nanjingHealth: 1,
  speed: 1, lateSpeed: 1, spacing: 1, lateSpacing: 1,
  reward: 1, lateReward: 1, funds: 1, lateFunds: 1, damage: 1,
});

// Generated from the selected replayable release in docs/balance-history.json.
export const ACTIVE_BALANCE = Object.freeze({
  "health": 0.8285,
  "cityHealth": 1.02408,
  "eraHealth": 1.3,
  "finaleHealth": 1,
  "xianHealth": 1,
  "chengduHealth": 1.1,
  "hangzhouHealth": 1.24,
  "nanjingHealth": 1,
  "speed": 1,
  "lateSpeed": 1,
  "spacing": 1,
  "lateSpacing": 1,
  "reward": 2.15,
  "lateReward": 1,
  "funds": 1.71532,
  "lateFunds": 2.43371,
  "damage": 1
});

export function stageTuning(profile, cityId, eraIndex) {
  const c = Math.max(0, cities.indexOf(cityId)) / 5;
  const e = Math.max(0, Math.min(5, eraIndex)) / 5;
  const depth = (c + e) / 2;
  return {
    healthScale: profile.health * (profile[cityId+'Health'] ?? 1) * profile.cityHealth ** c * profile.eraHealth ** e * profile.finaleHealth ** (c * e),
    speedScale: profile.speed * profile.lateSpeed ** depth,
    spacingScale: profile.spacing * profile.lateSpacing ** depth,
    rewardScale: profile.reward * profile.lateReward ** depth,
    goldScale: profile.funds * profile.lateFunds ** depth,
    damageScale: profile.damage,
  };
}
