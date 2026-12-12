# Campaign balance for the wave releases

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

## Reproduce the results

Use Node.js 20 or newer in the release you want to play.

```sh
node scripts/balance/run.mjs verify
node scripts/balance/run.mjs report
node scripts/balance/run.mjs frames
node scripts/balance/run.mjs inspect beijing-5
node scripts/balance/run.mjs materialize current ../ramparts-play
```

The first command checks the full release against its recorded results, defending all five waves on every stage and difficulty. The report command prints each gate result. The frames command reruns the same decisions at 60 Hz. The inspect command prints the final building types, levels, site IDs and remaining gate on a specific stage, with zero-based era indices. To play an export, run `python3 -m http.server 8000 --directory ../ramparts-play` and open `http://localhost:8000`.

The optional `node scripts/balance/layout-probes.mjs` repeats the pressure fit and prints its selected terrain values. It tests health levels across each actual layout. The selection rewards viable tactical defenses and a gradually more demanding seven-site curve, and preserves individual Hard enemy strength alongside its greater headcount.

The per-stage ledgers list wave sizes, used routes, grouped formations, battle duration, leaks and gate results. [v2 ledger](balance-v2.json) · [v3 ledger](balance-v3.json)

## Archived balance revisions

Use a clone with the historical commits available. Its original engine, loadouts and rules are used for each revision.

```sh
node scripts/balance/run.mjs inspect 172
node scripts/balance/run.mjs materialize 72 ../ramparts-072
node scripts/balance/run.mjs verify 200
```

[Versions 001–100](balance-v001-100.md) · [Versions 101–200 and v1.0](balance-v101-200.md)
