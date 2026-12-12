# Archived campaign balance · versions 101–200

These results were recorded on the first major release. To replay or export these versions, use its original engine and scripts.

```sh
git worktree add --detach ../ramparts-v1 85729d0f06bbd79049a0592d6ecb9de0f8824ad8
cd ../ramparts-v1
node scripts/balance/run.mjs verify
```

Revision **200** is the default for the 36 era-first stages. Stages ranged from **101 to 287 attackers**. Successful Normal defenses under the active build plan lasted **163–273 simulation seconds**, including the last enemies already on the road.

| Difficulty | Two towers, no purchases | Seven-site build order | Map-aware active play |
|---|---:|---:|---:|
| easy | 1/36 | 36/36 | 36/36 |
| normal | 1/36 | 24/36 | 36/36 |
| hard | 0/36 | 10/36 | 36/36 |

The table counts cleared stages under the three scripted play styles. It measures these building decisions in the game engine. A human player’s clear rate will depend on their choices.

## Play styles and progression

- **Two towers.** Build a watchtower at site 2 and a garrison at site 4. Keep the starting layout for the whole assault.
- **Seven sites.** Use the same seven numbered plots on every layout. Begin with two buildings. Attempt one purchase every five simulated seconds. Build earned artillery/fire and upgrade in construction order after filling the sites.
- **Map-aware play.** Measure road coverage on the current city-era map, cluster support near existing defenses, select from previously earned blueprints, and reinvest from kills every half second. If the mixed layout fails, replay with a multi-target artillery/volley cluster. Both layouts use ordinary map clicks, build costs and upgrade caps. The winning plan and gate are available with `inspect`.
- **Entry state.** An individual test enters a stage with the inventory earned by clearing the six cities in each preceding era and all earlier cities in the current era. Campaign rewards are shared across difficulty settings. This allows each strategy to be tested on an unlocked late stage regardless of its earlier losses.
- **Metrics.** A surviving gate after the final enemy is a win. Each hash covers every mode, stage, policy, outcome, kills, leaks and simulated time. A leak counts one enemy, including enemies that take several points off the gate. Alive enemies still on the road when the gate falls are excluded.

## Selection and replay

All 100 numbered configurations were tested across 36 stages, three difficulty modes and three policies (**32,400 stage/mode/policy results**, plus retries for the alternate active plan). Revision 101 kept the old global settings on the new campaign and won 14/36 with active Normal play. Later revisions compared attack pressure, cadence, starting money, bounties and how those values change across eras and cities. Each new batch starts from the best configuration measured so far. The release challenge tested 18 additional local proposals against v158, minimizing the documented loss, with scores 26.255 for the parent and 26.097 for v200.

To fit the individual routes, a preliminary sweep tested 13 global health levels against all 36 layouts, three modes and three policies. For each layout it selected a reference strength that kept active play viable on Hard and moved the seven-site Normal result toward a gate target that decreases with era and city. Run `node scripts/balance/layout-probes.mjs` to print these strengths. The numbered search varies how strongly they affect the final stage settings.

The [ledger](balance-history-101-200.json) records each candidate’s exact changes, parent, three-mode results, score and replay digest. [The search](../scripts/balance/search.mjs) prioritizes reachable stages across the three settings, then separates regular and active play while favoring more pressure in later cities and eras. In an equal-score release challenge the first tested qualifying proposal wins.

Run these commands from the repository root with Node.js 20 or newer.

```sh
node scripts/balance/run.mjs verify
node scripts/balance/run.mjs inspect 172
node scripts/balance/run.mjs materialize 172 ../ramparts-172
cd ../ramparts-172
python3 -m http.server 8000
```

Open `http://localhost:8000`. The export directory must be new. `node scripts/balance/run.mjs calibrate` regenerates the current ledger, report and selected profile from the first candidate. A clone containing the original commit can also export versions 001–100 with `materialize`. [The archived report](balance-v001-100.md) gives the exact git worktree command for the original single-mode engine. [The original ledger](balance-history.json) retains all 100 earlier results.

## Remaining gate, 0–15

### Normal · seven-site build order

| City | Prehistory | Shang–Zhou | Qin–Han | Tang–Song | Ming–Qing | Modern |
|---|---:|---:|---:|---:|---:|---:|
| Jinzhou | 15 | 15 | 15 | 15 | 4 | 2 |
| Xi’an | 15 | 15 | 12 | 15 | 0 | 3 |
| Chengdu | 15 | 15 | 2 | 0 | 0 | 0 |
| Hangzhou | 15 | 15 | 15 | 0 | 0 | 6 |
| Nanjing | 15 | 9 | 12 | 0 | 0 | 0 |
| Beijing | 15 | 15 | 6 | 0 | 0 | 0 |

### Normal · map-aware active play

| City | Prehistory | Shang–Zhou | Qin–Han | Tang–Song | Ming–Qing | Modern |
|---|---:|---:|---:|---:|---:|---:|
| Jinzhou | 15 | 15 | 15 | 15 | 15 | 15 |
| Xi’an | 15 | 15 | 15 | 15 | 15 | 15 |
| Chengdu | 15 | 15 | 15 | 15 | 15 | 15 |
| Hangzhou | 15 | 15 | 15 | 15 | 15 | 15 |
| Nanjing | 15 | 15 | 15 | 15 | 15 | 15 |
| Beijing | 15 | 15 | 15 | 15 | 15 | 15 |

### Hard · map-aware active play

| City | Prehistory | Shang–Zhou | Qin–Han | Tang–Song | Ming–Qing | Modern |
|---|---:|---:|---:|---:|---:|---:|
| Jinzhou | 15 | 15 | 6 | 9 | 15 | 12 |
| Xi’an | 15 | 15 | 12 | 12 | 9 | 12 |
| Chengdu | 15 | 15 | 7 | 9 | 9 | 9 |
| Hangzhou | 15 | 15 | 15 | 12 | 15 | 15 |
| Nanjing | 15 | 15 | 15 | 15 | 12 | 9 |
| Beijing | 12 | 15 | 12 | 9 | 9 | 4 |

The active policy used its alternate barrage plan on Hard at nanjing-3, xian-4, nanjing-4, beijing-4, nanjing-5. Stage IDs use era indices 0–5.
