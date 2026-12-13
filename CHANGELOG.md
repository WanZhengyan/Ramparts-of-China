# Changelog

## v1.7 · Across the valley · December 13, 2026

- Switch between Perspective, Low angle and Overhead on all 42 battlefields. Try [Hangzhou at night](https://wanzhengyan.github.io/Ramparts-of-China/?lang=en&view=hangzhou&era=3&camera=low&wave=3) or press **V** in battle.
- Each city has its own skyline. Mountains, mist, trees and riverbanks extend past the playable roads. In the tilted views, buildings change pitch with distance and troops turn as they follow the bends.
- Site selection, rally flags, the minimap and combat effects follow the new camera. Existing saves, rewards and mission balance carry over.

## v1.6 · Painted landscapes · December 13, 2026

- Rebuilt all 18 defenses as 3D models. Open the [model viewer](https://wanzhengyan.github.io/Ramparts-of-China/?model=archer&age=4&level=3) to rotate a building and compare its upgrades.
- Refined fortresses across all 42 city and era combinations. Roof ridges, gatehouses and walls catch the light as the scenery changes across seven eras.
- Added depth to terrain and village rooftops. Snow gathers on Chengdu’s bamboo, willows shade Hangzhou’s banks and autumn maples line Nanjing’s hills.
- Kept campaign progress and combat rules unchanged. All 126 stage and difficulty combinations use the [v1.5 balance results](docs/balance.md).

## v1.5 · Under siege · December 13, 2026

- Eight battlefields now funnel traffic toward one fort, including Modern Chengdu. Twenty-one have two forts and thirteen have three. The same city can switch layouts as the campaign advances.
- Redrew the armies for all seven eras, including new riders and command silhouettes. Scout shows each troop’s portrait, behavior and headcount for the current stage.
- Ember envoys, signal operators and rift weavers start targeting towers in the last three eras. A warning marks their target. Guards, stuns and kills interrupt an attack.
- Damaged towers repair themselves. Add a rechargeable shield on the same building for 40 funds. At zero durability a tower goes offline until it recovers to 30%.
- Added the [enemy guide and shield drill](https://wanzhengyan.github.io/Ramparts-of-China/?lang=en&troops=4#regiments) to the campaign page. The drill uses separate practice funds and never writes campaign results.
- Replayed every stage on all three difficulties. See the [balance report](docs/balance.md) for tower hits, recovery and the effect of shields.

## v1.4 · Hold every fort · December 13, 2026

- Defend two forts on 29 maps and three forts on 13 maps. All forts share 15 defense points. Each wave and each full siege split the attackers as evenly as whole numbers allow.
- Follow a single destination on the battlefield or in Scout. Preview any wave from the campaign page, including locked stages. Select a numbered fort to trace the roads leading to it.
- Enemies enter individually. Gaps, road positions and pace vary from run to run. A unit keeps its speed variation within 5.5% of its normal pace. Adjusted Modern and Future Nanjing on Hard after testing different arrival patterns.
- Added seven musical themes and six city motifs. The game menu shows the current piece and offers independent music and sound controls.
- Updated English and Chinese instructions, blueprint descriptions and battle feedback. The site and battle tabs share an icon drawn from the Tang–Song Beijing gatehouse.
- Organized the source under `src/`, separated the [player guide](docs/gameplay.md) from the [balance reports](docs/balance.md), and added checks for release assets and documentation. Existing campaign saves retain their original storage keys.

Earlier builds used whole-number labels. The headings below match the update history on the website. The archived commits and balance reports retain their original names.

## v1.3 · Seven changing landscapes (formerly v4)

Each era gained its own scenery, lighting and animation. The campaign page added city and era previews.

## v1.2 · Beyond the city walls (formerly v3)

The Future era brought the campaign to 42 missions. Six more blueprints expanded the later eras, including the Laser Tower, EMP Tower and Gravity Tower.

## v1.1 · At the crossroads (formerly v2)

Added branching roads, five waves with early calls, larger garrisons and medical wings that attach to camps.

## v1.0 · The original campaign (formerly v1)

Six cities, six eras, twelve blueprints and three difficulties. Numbers 001–200 in the archives refer to balance experiments.
