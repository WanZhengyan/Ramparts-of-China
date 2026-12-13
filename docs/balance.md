# Tower siege and campaign balance · v1.5 through v1.7

The v1.6 artwork and v1.7 camera updates keep the v1.5 route geometry, combat rules and stage tuning. All three versions use the [same replay ledger](balance-v1.5.json).

The campaign has 8 single-fort, 21 dual-fort and 13 triple-fort boards. All defend a shared pool of 15 lives over five waves. The benchmark buys defenses with earned funds and uses only the blueprints unlocked by earlier first clears.

| Difficulty | Two opening buildings | Seven-site build order | Adaptive defense |
|---|---:|---:|---:|
| easy | 1/42 | 42/42 | 42/42 |
| normal | 1/42 | 25/42 | 42/42 |
| hard | 0/42 | 10/42 | 42/42 |

The two-building defense never reinvests. The seven-site order makes one purchase every five seconds. The adaptive defense weighs road coverage, reinforces exposed forts and upgrades its best attackers. It can buy a 40-fund ward on a threatened tower. If its first layout fails, it can retry with artillery, patrols or a garrison screen. One opening prioritizes a ward on an upgraded tower, and another keeps the funds for offensive upgrades.

## What hit the towers

Recorded impacts below come from the adaptive player’s 18 complete runs per era (six cities × three difficulties), using the default pace seed. Each attacker with the siege role replaces one ordinary foot soldier. A landed shot can still deal reduced damage to a warded tower while its ward recharges.

| Era / siege unit | Siege units sent | Landed hits | Fully blocked | Tower HP lost | Tower HP healed | Outages | Automatic restarts | Wards bought |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Ming–Qing / Ember envoys | 331 | 162 | 165 | 7,128 | 7,266 | 2 | 2 | 44 |
| Modern / Signal operators | 426 | 594 | 193 | 14,369 | 14,574 | 31 | 31 | 60 |
| Future / Rift weavers | 506 | 484 | 349 | 17,220 | 17,444 | 7 | 7 | 70 |

A tower at zero HP stops firing. After five seconds without damage it recovers HP, and recovers faster during a wave break. It returns to service at 30% HP. An upgrade adds 20 maximum HP and preserves the current health percentage. That enlarges the absolute HP deficit of a damaged tower, so subsequent healing can exceed the damage recorded from enemy shots. The ledger tracks actual state transitions, paid ward purchases and the damage at each fortress. The seven era-specific troop rosters and each stage’s exclusive unit counts are recorded alongside the battle results. [v1.5 stage ledger](balance-v1.5.json)

On Modern Nanjing Hard, 31 Signal operators completed 61 shots against the adaptive defense. Its five wards cost 200 funds and fully blocked 11 impacts. The other 50 dealt 1,161 tower damage. The defense recorded two outages and two automatic restarts, and the fortress finished with all 15 lives.

A paired run repeated the first-choice build across all 54 late-era challenges. Allowing paid wards reduced observed tower outages from 209 to 40 and increased clears from 39 to 41. Wards share the offensive build budget. The underfunded stages can still benefit from a different build order.

Eight Hard stages received local adjustments after the previous settings lost seeded runs. Six received only enemy HP changes. Ming–Qing Hangzhou received 12% more starting funds, and Modern Hangzhou received 18% more with 6% lower enemy HP. Other boards and all Easy and Normal settings keep their previous pressure values.

## Replay

```sh
node scripts/balance/run.mjs verify
node scripts/balance/run.mjs frames
node scripts/balance/run.mjs seedcheck 89
node scripts/balance/run.mjs wardcheck
node scripts/balance/run.mjs inspect nanjing-5
```

The default seed, ten alternate pacing seeds (1, 17, 37, 89, 277, 503, 2026, 8091, 65537 and 3735928559) and a default-seed 60 Hz replay all cleared the full 126 challenges with an earned adaptive build. Four further full-campaign checks used seeds 42, 1729, 20261204 and 314159. On seed 42, Future Xi’an Hard finished with 11/15 lives after opening with two laser towers and supporting them with an EMP tower and chain damage. The verifier reproduces the default ledger and checks every road, wave and gate, plus siege impacts, disabled towers and repairs. The frames command replays at 60 Hz. The ward comparison repeats the same first-choice build on every late-era difficulty with ward purchases turned off and on, conserving all normal build and upgrade costs.

## Archived v1.4 results

To replay the original v1.4 simulation, run the verifier in its published source tree.

```sh
git worktree add --detach ../ramparts-v1.4 c6b2c6a3b2b5eca0aeabae876601df1e7837c847
cd ../ramparts-v1.4
node scripts/balance/run.mjs verify
```

All 42 city-era battlefields have two or three separate fortresses and share 15 lives. A surviving force breaches its own road’s fortress. Each of the five waves divides its attackers evenly between the available fortresses, at the individual enemy level. If the wave size does not divide evenly, some forts receive one extra attacker.

| Difficulty | Two opening buildings | Seven-site build order | Multi-fort tactical defense |
|---|---:|---:|---:|
| easy | 1/42 | 42/42 | 42/42 |
| normal | 1/42 | 27/42 | 42/42 |
| hard | 0/42 | 12/42 | 42/42 |

The seven-site build spends every five seconds in a fixed order. The tactical defense allocates coverage by fortress, weights the least-protected routes more heavily and responds to damage at each gate. It can invest in earned long-range patrol towers or artillery, upgrade on shared road segments, and fit a field infirmary to a garrison. It calls waves early when its defenders are healthy.

### Future Beijing in v1.4

| Difficulty | Attackers at forts 1 / 2 / 3 | Combined enemy HP | Individual gap range (seconds) | Seven-site lives | Tactical lives |
|---|---|---:|---:|---:|---:|
| easy | 106 / 107 / 106 | 70,194 | 0.26–1.92 | 4/15 | 15/15 |
| normal | 128 / 129 / 128 | 122,168 | 0.27–1.63 | 0/15 | 15/15 |
| hard | 170 / 171 / 171 | 236,811 | 0.22–1.58 | 0/15 | 15/15 |

Across v1.4’s 42 layouts, Hard fields 1.45–2.44 times the total enemy HP of Normal. Hard sends more attackers on every stage. Each attacker enters at its own instant and has a seeded speed multiplier between 0.945 and 1.055. The table shows the shortest and longest interval inside any wave. The benchmark verifies all 630 wave allocations from individual spawn records, all 126 stage totals, and every recorded gate’s share of the lost lives.

The active defense also cleared all 126 challenges with ten alternate pacing seeds (1, 17, 37, 89, 277, 503, 2026, 8091, 65537 and 3735928559) and at 60 Hz under the default seed. Modern and Future Nanjing on Hard were also checked against 12 additional pacing draws and against seed 89 at 60 Hz. Run `node scripts/balance/run.mjs verify` to reproduce the recorded outcomes, `node scripts/balance/run.mjs frames` for a 60 Hz replay, `node scripts/balance/run.mjs seedcheck 89` for a different pace draw, and `node scripts/balance/run.mjs inspect beijing-6` to see the final gate damage and building positions. The ledger lists headcounts and enemy HP per fort, each wave’s allocation, total gate damage and the tactical build that cleared the map. [v1.4 stage ledger](balance-v1.4.json)

## Historical single-fort releases

The previous commits and archived reports use their original version labels. See the [changelog](../CHANGELOG.md) for the mapping to the current version series.

The figures below were measured in the original release trees. v4 shared v3’s combat ledger. To reproduce those results, check out the published release before running its verifier.

```sh
git worktree add --detach ../ramparts-v4 1421d947373073eadf224dc848f2b3b5e5bf3288
git worktree add --detach ../ramparts-v3 b8dfa2ed471d68890a0543cd1bb64a41f1662ae8
git worktree add --detach ../ramparts-v2 4913f3a81a48c305f027a559d6214ffd4129d8b7
```

Each mission has five waves. Survivors must finish the road before the next intermission. Stage entry, plots, reinvestment, camp healing, route coverage and the nine-second countdown use the same engine and unlock rules as the browser game.

| Release | Difficulty | Two opening buildings | Seven-site build order | Map-aware active play |
|---|---|---:|---:|---:|
| v2 | easy | 1/36 | 36/36 | 36/36 |
| v2 | normal | 1/36 | 26/36 | 36/36 |
| v2 | hard | 0/36 | 12/36 | 36/36 |
| v3 | easy | 1/42 | 42/42 | 42/42 |
| v3 | normal | 1/42 | 27/42 | 42/42 |
| v3 | hard | 0/42 | 12/42 | 42/42 |

Each fraction counts a scripted play style’s clears across all cities and eras on that difficulty. The seven-site player makes one purchase every five seconds, fills the same plots with watchtowers, garrisons and earned artillery, then upgrades in construction order. The passive opening never reinvests.

Active play scores available plots by the length of all approaching routes under fire, including shared stretches, then buys upgraded offensive towers and support. It can attach a field infirmary to damaged garrisons. A stage that defeats the first build is retried with a heavy area-damage cluster or a camp-centered defense. A healthy formation can call the next wave early for supplies. These plans use only defenses already earned by preceding first clears.

## The Future Beijing siege in v3

| Difficulty | Attackers | Enemy HP, all waves | Formations | Seconds per formation | Seven-site gate | Active gate |
|---|---:|---:|---:|---:|---:|---:|
| easy | 319 | 75842 | 194 | 1.44 | 12/15 | 15/15 |
| normal | 385 | 131883 | 233 | 1.20 | 0/15 | 9/15 |
| hard | 512 | 206824 | 281 | 1.31 | 0/15 | 3/15 |

Across all 42 v3 maps, Hard has 1.42–2.27 times the combined enemy HP of Normal. Hard formations enter farther apart and carry more units across the available routes. Formation intervals above use the authored spawn time, excluding intermissions and the time spent clearing stragglers. Gate values come from standard 50 ms engine substeps.

Release v4 shares the v3 campaign balance, 42 layouts and benchmark ledger. Release v2 replays its own six-era ledger.

## Reproduce a release

Use Node.js 20 or newer in the release you want to play.

```sh
node scripts/balance/run.mjs verify
node scripts/balance/run.mjs report
node scripts/balance/run.mjs frames
node scripts/balance/run.mjs inspect beijing-5
node scripts/balance/run.mjs materialize current ../ramparts-play
```

The first command checks the full release against its recorded results, defending all five waves on every stage and difficulty. The report command prints each gate result. The frames command reruns the same decisions at 60 Hz. The inspect command prints the final building types, levels, site IDs and remaining gate on a specific stage, with zero-based era indices. To play an export, run `python3 -m http.server 8000 --directory ../ramparts-play` and open `http://localhost:8000`.

In the archived v3 checkout, the optional `node scripts/balance/layout-probes.mjs` repeats the pressure fit and prints its selected terrain values. It tests health levels across each actual layout. The selection rewards viable tactical defenses and a gradually more demanding seven-site curve, and preserves individual Hard enemy strength alongside its greater headcount.

The per-stage ledgers list wave sizes, used routes, grouped formations, battle duration, leaks and gate results. [v2 ledger](balance-v2.json) · [v3 ledger](balance-v3.json)

## Archived balance revisions

Use a clone with the historical commits available. Its original engine, loadouts and rules are used for each revision.

```sh
node scripts/balance/run.mjs inspect 172
node scripts/balance/run.mjs materialize 72 ../ramparts-072
node scripts/balance/run.mjs verify 200
```

[Versions 001–100](balance-v001-100.md) · [Versions 101–200 and v1.0](balance-v101-200.md)
