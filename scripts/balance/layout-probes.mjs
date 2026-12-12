import {BASE_PROFILE} from './search.mjs';
import {withEvaluators} from './pool.mjs';

const healthLevels = [.24, .28, .32, .36, .40, .45, .51, .58, .66, .75, .85, 1, 1.2];
const profiles = healthLevels.map(health => ({
  ...BASE_PROFILE, health, eraHealth:1.05, cityHealth:1.12, finaleHealth:1,
  reward:4, funds:1.7, lateFunds:1.85,
}));

function rateLayout(measured, health, index) {
  const city = index % 6;
  const era = Math.floor(index / 6);
  const target = Math.max(0, Math.min(15, 20 - era*4.25 - city*1.45));
  const [easy, normal, hard] = measured.records.slice(index*3, index*3+3);
  const {fixed, standard, active} = normal;
  const failedActiveRuns = Number(!hard.active.won) + Number(!active.won) + Number(!easy.active.won);
  // Keep all three modes reachable, then fit the ordinary build to the intended gate curve.
  const score = 999*failedActiveRuns
    + .10*Math.abs(hard.active.lives - Math.max(5, 13-(era+city)/2))
    + .02*Math.abs(health-.55) + Math.abs(standard.lives-target)
    + .35*Math.max(0, 3-hard.active.lives) + .40*Math.max(0, 8-active.lives)
    + (target<3 ? 4*Number(standard.won) : 0)
    + .2*Math.abs(hard.standard.lives-Math.max(0, target-5))
    + (index===0 && !fixed.won ? 50 : 0);
  return {id:normal.id, idx:index, score, health, normal:standard.lives,
    hard:hard.active.lives, active:active.lives, easy:easy.standard.lives};
}

await withEvaluators(async batch => {
  const measurements = await batch(profiles);
  const routes = Array.from({length:36}, (_, index) => measurements
    .map((measurement, i) => rateLayout(measurement, healthLevels[i], index))
    .reduce((best, next) => next.score < best.score ? next : best));
  console.log(JSON.stringify(routes));
});
