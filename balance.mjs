import {ERA_COUNT} from './campaign.mjs';

const cities = ['jinzhou', 'xian', 'chengdu', 'hangzhou', 'nanjing', 'beijing'];

// One row per period in campaign order, starting with Prehistory. Each column is a city.
// The calibration replays real buildings, wave breaks, lane coverage and earned unlocks.
const routesV2 = [
  [0.23, 0.9, 1.24, 0.98, 0.9, 1.06],
  [1.06, 0.7, 0.98, 0.9, 0.83, 1.06],
  [0.64, 0.7, 0.98, 0.76, 0.64, 0.7],
  [0.64, 0.7, 0.64, 0.64, 0.53, 0.64],
  [0.58, 0.58, 0.7, 0.64, 0.58, 0.64],
  [0.53, 0.44, 0.53, 0.64, 0.44, 0.36],
];
const hardRoutesV2 = [
  [0.2, 0.83, 1.15, 0.9, 0.83, 0.98],
  [1.06, 0.64, 0.9, 0.83, 0.76, 0.76],
  [0.64, 0.58, 0.9, 0.9, 0.7, 0.64],
  [0.58, 0.64, 0.64, 0.58, 0.48, 0.58],
  [0.53, 0.53, 0.64, 0.53, 0.44, 0.48],
  [0.4, 0.4, 0.44, 0.48, 0.4, 0.26],
];
const routesV3 = [
  [0.23, 0.9, 1.24, 0.98, 0.9, 1.06],
  [1.06, 0.7, 0.98, 0.9, 0.83, 1.06],
  [0.64, 0.7, 0.98, 0.76, 0.64, 0.7],
  [0.64, 0.7, 0.64, 0.48, 0.48, 0.7],
  [0.58, 0.44, 0.58, 0.64, 0.58, 0.64],
  [0.53, 0.44, 0.53, 0.44, 0.48, 0.36],
  [0.53, 0.48, 0.53, 0.44, 0.48, 0.44],
];
const hardRoutesV3 = [
  [0.2, 0.83, 1.15, 0.9, 0.83, 0.98],
  [1.06, 0.64, 0.9, 0.83, 0.76, 0.76],
  [0.64, 0.58, 0.9, 0.9, 0.7, 0.64],
  [0.58, 0.64, 0.58, 0.4, 0.44, 0.53],
  [0.48, 0.4, 0.58, 0.53, 0.44, 0.48],
  [0.4, 0.36, 0.44, 0.36, 0.44, 0.32],
  [0.4, 0.36, 0.44, 0.36, 0.36, 0.32],
];

export const NEUTRAL_BALANCE = Object.freeze({
  health:1, spacing:1, speed:1, damage:1, reward:2.6, funds:1.52, lateFunds:1.6,
  hard:{spacing:1.32},
});

export const ACTIVE_BALANCE = Object.freeze({
  ...NEUTRAL_BALANCE,
  routes:ERA_COUNT===6 ? routesV2 : routesV3,
  hard:{...NEUTRAL_BALANCE.hard,routes:ERA_COUNT===6 ? hardRoutesV2 : hardRoutesV3},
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
    goldScale:profile.funds*profile.lateFunds**depth,
    damageScale:profile.damage,
  };
}
