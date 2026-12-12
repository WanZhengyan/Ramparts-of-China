# Campaign balance, versions 001–100

Historical report for the city-first, single-difficulty release. Use its original engine and tools for these commands.

```sh
git worktree add --detach ../ramparts-original-100 6e73fc71ab8531477b63007fcf6301b485395431
cd ../ramparts-original-100
```


Release **100** was measured on 36 city-era stages. The two-tower opener cleared **1/36**, the regular seven-site plan cleared **25/36**, and the coverage-based reinvesting plan cleared **36/36**. Beijing Modern ended with **6/15** gate strength under the reinvesting plan.

Each numbered version is a distinct playable parameter set evaluated in 108 deterministic games. Across 100 versions this is **10,800 games**, plus 36 unnumbered candidates for the final release. Results describe the specific scripted policies below. Human players may obtain different results.

## Reproduce or play a historical version

Run these commands from the repository root with Node.js 20 or later. The tools use built-in Node.js modules.

```sh
node scripts/balance/run.mjs verify
node scripts/balance/run.mjs inspect 042
node scripts/balance/run.mjs materialize 042 ../ramparts-042
cd ../ramparts-042
python3 -m http.server 8000
```

Open `http://localhost:8000` to play that revision through the normal website. The export must be a new directory outside the source tree. The original release used revision 100. `node scripts/balance/run.mjs calibrate` reruns the adaptive search and writes the release profile, ledger and this report.

## Policies and metrics

- **Fixed opener.** Build a watchtower on site 2 and a garrison on site 4 before combat. Make no further purchases.
- **Regular seven-site plan.** Use the same site and role sequence on every map. Start with two structures, then attempt one purchase every five simulation seconds. Fill seven sites, then upgrade in build order. This policy spends kill income and uses artillery and fire after they are earned.
- **Coverage-based reinvestment.** Estimate how much road each potential tower can cover. Place a garrison within range of supporting towers, use earned fire, multi-target and support buildings, and prioritize the second level of the volley tower. Check for purchases every half second. All purchases use the mission’s starting funds and actual combat bounties.
- **Loadout.** Each independent stage begins with exactly the inventory earned by clearing preceding stages in campaign order. This models replay on a legitimately unlocked map even when a policy fails an earlier test.
- **Outcome.** A clear requires a standing gate after the last enemy. Leaks count units crossing the gate before the result, including on a loss. Remaining gate runs from zero to fifteen. Each digest covers every stage and policy, including kills and leak counts.

## Selection

Version 001 used neutral multipliers and returned 1/3/5 wins for fixed/regular/reinvesting play. The search compared changes to enemy health, movement, arrival spacing, opening funds, kill bounties and tower power, including separate city and era curves. Later batches challenge the best previously measured revision.

The scoring function in [search.mjs](../scripts/balance/search.mjs) prioritizes viable active defense in all 36 stages, then a harder later campaign for regular play. The final release challenged version 029 (loss 9.95) with 36 alternative local adjustments. Version 100 scored 9.95. The finalist must produce a new measured outcome digest and match or beat the previous best loss. Tied eligible scores use the first proposal in source order. The complete [ledger](balance-history.json) records each parent, changed settings, three results and digest, plus all release probes.

## Remaining gate by policy

Zero means the gate fell. Full strength is 15.

### Regular seven-site plan

| City | Prehistory | Shang–Zhou | Qin–Han | Tang–Song | Ming–Qing | Modern |
|---|---:|---:|---:|---:|---:|---:|
| jinzhou | 15 | 15 | 15 | 15 | 15 | 7 |
| xian | 15 | 15 | 12 | 10 | 12 | 0 |
| chengdu | 15 | 15 | 12 | 12 | 9 | 0 |
| hangzhou | 15 | 15 | 7 | 9 | 0 | 0 |
| nanjing | 15 | 12 | 4 | 0 | 0 | 0 |
| beijing | 15 | 12 | 0 | 0 | 0 | 0 |

### Coverage-based reinvestment

| City | Prehistory | Shang–Zhou | Qin–Han | Tang–Song | Ming–Qing | Modern |
|---|---:|---:|---:|---:|---:|---:|
| jinzhou | 15 | 15 | 15 | 15 | 15 | 15 |
| xian | 15 | 15 | 15 | 15 | 15 | 12 |
| chengdu | 15 | 15 | 15 | 15 | 15 | 15 |
| hangzhou | 15 | 15 | 9 | 15 | 15 | 15 |
| nanjing | 15 | 15 | 15 | 15 | 15 | 6 |
| beijing | 15 | 15 | 15 | 12 | 6 | 6 |

### Fixed opener

| City | Prehistory | Shang–Zhou | Qin–Han | Tang–Song | Ming–Qing | Modern |
|---|---:|---:|---:|---:|---:|---:|
| jinzhou | 4 | 0 | 0 | 0 | 0 | 0 |
| xian | 0 | 0 | 0 | 0 | 0 | 0 |
| chengdu | 0 | 0 | 0 | 0 | 0 | 0 |
| hangzhou | 0 | 0 | 0 | 0 | 0 | 0 |
| nanjing | 0 | 0 | 0 | 0 | 0 | 0 |
| beijing | 0 | 0 | 0 | 0 | 0 | 0 |
