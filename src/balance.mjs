const cities = ['jinzhou', 'xian', 'chengdu', 'hangzhou', 'nanjing', 'beijing'];

// One row per period in campaign order, starting with Prehistory. Each column is a city.
// The calibration replays real buildings, wave breaks, lane coverage and earned unlocks.
const routes = [
  [0.29, 0.9, 1.15, 0.98, 0.76, 0.98],
  [1.06, 0.64, 0.83, 0.9, 0.7, 0.9],
  [0.58, 0.58, 0.9, 0.7, 0.7, 0.58],
  [0.64, 0.58, 0.64, 0.53, 0.58, 0.58],
  [0.53, 0.64, 0.58, 0.76, 0.53, 0.58],
  [0.48, 0.4512, 0.4, 0.64, 0.53, 0.44],
  [0.53, 0.53, 0.58, 0.48, 0.4, 0.4],
];
const hardRoutes = [
  [0.26, 0.83, 1.06, 0.9, 0.7, 0.9],
  [0.98, 0.58, 0.83, 1.06, 0.64, 0.76],
  [0.53, 0.44, 0.76, 0.76, 0.58, 0.64],
  [0.58, 0.53, 0.5452, 0.4, 0.53, 0.48],
  [0.4, 0.47329, 0.53, 0.6016, 0.4136, 0.4512],
  [0.42413, 0.37224, 0.36, 0.4982, 0.40075, 0.32],
  [0.40533, 0.376, 0.4128, 0.38803, 0.32148, 0.376],
];

export const NEUTRAL_BALANCE = Object.freeze({
  health:1, spacing:1, speed:1, damage:1, reward:2.6, funds:1.52, lateFunds:1.6,
  hard:{spacing:1.32},
});

export const ACTIVE_BALANCE = Object.freeze({
  ...NEUTRAL_BALANCE,
  routes,
  // These exposed Hangzhou boards need room for a ward in the opening budget.
  hard:{...NEUTRAL_BALANCE.hard,routes:hardRoutes,openingFunds:{'hangzhou-4':1.12,'hangzhou-5':1.18}},
});

export function stageTuning(profile, cityId, eraIndex, difficulty='normal') {
  const city=Math.max(0, cities.indexOf(cityId));
  const era=Math.max(0, Math.min(6, eraIndex));
  const depth=(city/5+era/6)/2;
  const mode=profile[difficulty] ?? {};
  const route=mode.routes?.[era]?.[city] ?? profile.routes?.[era]?.[city] ?? 1;
  return {
    healthScale:profile.health*route*(mode.health??1),
    speedScale:profile.speed,
    spacingScale:profile.spacing*(mode.spacing??1),
    rewardScale:profile.reward,
    goldScale:profile.funds*profile.lateFunds**depth*(mode.openingFunds?.[cityId+'-'+era]??1),
    damageScale:profile.damage,
  };
}
