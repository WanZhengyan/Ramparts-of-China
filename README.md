# Ramparts of China

[Play](https://wanzhengyan.github.io/Ramparts-of-China/) · [Tutorial](https://wanzhengyan.github.io/Ramparts-of-China/play.html?city=jinzhou&era=0&lang=en&tutorial=1) · [Play in Chinese](https://wanzhengyan.github.io/Ramparts-of-China/?lang=zh) · [What’s new in v1.4](CHANGELOG.md)

A browser tower defense game set in six Chinese cities across seven eras. Begin at a wooden stockade in prehistoric Jinzhou. By the time you reach future Beijing, you’ll be defending three forts on a network of branching roads.

[![Future Beijing in play. Three numbered forts share the roads through the city.](docs/battlefield.webp)](https://wanzhengyan.github.io/Ramparts-of-China/?lang=en&view=beijing&era=6&difficulty=hard&wave=5)

[Watch the last wave in Beijing](https://wanzhengyan.github.io/Ramparts-of-China/?lang=en&view=beijing&era=6&difficulty=hard&wave=5). Select a numbered fort to highlight the roads leading to it. You can preview any of the 42 maps before unlocking it.

## Play

Place a tower near a junction, start the first wave and spend the funds from each kill. Drag a guard or a rally flag to cover a road. All forts share 15 defense points. Hold out for five waves to advance.

Clear the six cities in each era to enter the next. Collect 18 blueprints, try three difficulties and compare the music as you travel. Turn on **Background music** in the game menu. The interface and tutorial are available in English and Simplified Chinese.

[Controls, blueprints and saves](docs/gameplay.md) · [Balance results](docs/balance.md)

## Run locally

Serve the repository root and open [localhost:8000](http://localhost:8000/). The game uses native JavaScript modules, Canvas and Web Audio. There are no packages to install or build steps.

```sh
python3 -m http.server 8000
```

## Test

Use Node.js 20 or later. The second command replays 42 stages on three difficulties and checks the results against the release ledger.

```sh
node --test
node scripts/balance/run.mjs verify
```

To inspect just the final siege, run `node scripts/balance/run.mjs inspect beijing-6`. To export the static site into a new directory, run `node scripts/balance/run.mjs materialize current ../ramparts-site`.

## Code

| Start here | What it controls |
| --- | --- |
| [home.mjs](src/home.mjs) and [app.mjs](src/app.mjs) | Campaign preview, battle controls and language switching |
| [campaign.mjs](src/campaign.mjs) and [engine.mjs](src/engine.mjs) | Unlocks, saves, economy, movement and combat |
| [cities.mjs](src/cities.mjs), [roads.mjs](src/roads.mjs) and [exits.mjs](src/exits.mjs) | City layouts, routes and fort assignments |
| [deployment.mjs](src/deployment.mjs) | Rally points and troop reach |
| [renderer.mjs](src/renderer.mjs) and [scenery.mjs](src/scenery.mjs) | Battlefield drawing, animation and era-specific scenery |
| [music.mjs](src/music.mjs) | Era themes, city motifs and audio playback |
| [test](test/) and [scripts/balance](scripts/balance/) | Regression tests and simulation tools |

The `main` branch contains the source and documentation. The `gh-pages` branch serves the game at [Ramparts of China](https://wanzhengyan.github.io/Ramparts-of-China/).

© 2026 Zhengyan Wan · [Copyright and credits](COPYRIGHT.md)
