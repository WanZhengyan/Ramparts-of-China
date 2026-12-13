<p align="center">
  <a href="https://wanzhengyan.github.io/Ramparts-of-China/">
    <img src="assets/ramparts-landscape.webp" width="280" alt="A gatehouse and stone bridge at sunset in the mountains">
  </a>
</p>

<h1 align="center">Ramparts of China</h1>

<p align="center">
  <a href="https://wanzhengyan.github.io/Ramparts-of-China/"><strong>Play</strong></a> ·
  <a href="https://wanzhengyan.github.io/Ramparts-of-China/play.html?city=jinzhou&amp;era=0&amp;lang=en&amp;tutorial=1">Tutorial</a> ·
  <a href="https://wanzhengyan.github.io/Ramparts-of-China/?lang=en#screenshots">Screenshots</a> ·
  <a href="https://wanzhengyan.github.io/Ramparts-of-China/?lang=zh">Play in Chinese</a>
</p>

A browser tower defense game set in six Chinese cities across seven eras. Begin at a wooden stockade in prehistoric Jinzhou. By the time you reach future Beijing, you’ll be [defending three forts](https://wanzhengyan.github.io/Ramparts-of-China/?lang=en&view=beijing&era=6&difficulty=hard&wave=5) on a network of branching roads.

Open [Hangzhou by moonlight](https://wanzhengyan.github.io/Ramparts-of-China/?lang=en&era=3&view=hangzhou&camera=low&wave=3) and use the camera button to compare the valley from three angles. Press **V** in battle to switch views while keeping your selected site in focus.

Rotate a [Ming–Qing Watchtower](https://wanzhengyan.github.io/Ramparts-of-China/?model=archer&age=4&level=3) in the model viewer, then compare its roof and stonework across eras and upgrade levels. All 18 defenses have their own 3D models.

## Play

Place a tower near a junction, start the first wave and spend the funds from each kill. Drag a guard or a rally flag to cover a road. All forts share 15 defense points. Hold out for five waves to advance.

Try the [enemy guide and shield drill](https://wanzhengyan.github.io/Ramparts-of-China/?lang=en&troops=4#regiments). You can inspect every era’s troops before unlocking a map. From Ming–Qing onward, watch for enemies targeting your towers. Block them with infantry or fit a shield on the threatened site.

Clear the six cities in each era to enter the next. Collect 18 blueprints, try three difficulties and compare the music as you travel. Turn on **Background music** in the game menu. The interface and tutorial are available in English and Simplified Chinese.

[What’s new in v1.7](CHANGELOG.md) · [Controls, blueprints and saves](docs/gameplay.md) · [Balance results](docs/balance.md)

The [footer](https://wanzhengyan.github.io/Ramparts-of-China/?lang=en#visitors) counts distinct browsers across the homepage and game each day, resetting at midnight in Los Angeles (PST or PDT). The [counter](src/visitors.mjs) sends a random daily token without cookies, referrer or game data. The service stores a digest and day, and clears older entries on the next day's first valid visit. Browsers blocking storage can read the count without adding to it. A dash means the number is unavailable. Local copies and forks do not send visits.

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
| [regiments.mjs](src/regiments.mjs) and [siege.mjs](src/siege.mjs) | Era-specific troops, tower damage, repairs and shields |
| [characters.mjs](src/characters.mjs) and [siege-art.mjs](src/siege-art.mjs) | Animated troops, warnings and tower effects |
| [deployment.mjs](src/deployment.mjs) | Rally points and troop reach |
| [renderer.mjs](src/renderer.mjs), [scenery.mjs](src/scenery.mjs) and [groves.mjs](src/groves.mjs) | Battlefield drawing, lighting, villages and vegetation |
| [models.mjs](src/models.mjs), [halls.mjs](src/halls.mjs), [workshops.mjs](src/workshops.mjs) and [spires.mjs](src/spires.mjs) | Fortress and defense geometry |
| [music.mjs](src/music.mjs) | Era themes, city motifs and audio playback |
| [test](test/) and [scripts/balance](scripts/balance/) | Regression tests and simulation tools |

The `main` branch contains the source and documentation. The `gh-pages` branch serves the game at [Ramparts of China](https://wanzhengyan.github.io/Ramparts-of-China/).

© 2026 Zhengyan Wan · [Copyright and credits](COPYRIGHT.md)
