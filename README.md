# Ramparts of China · 九州城防

A bilingual browser tower defense game. Start with a slinger and a handful of guards outside a wooden stockade. The 42nd and final siege takes place at Beijing’s neon-lit Orbital Citadel.

**[Play on GitHub Pages](https://wanzhengyan.github.io/Jinzhou-Ramparts/?lang=en)** · [Original game site](https://ramparts-of-china.gifteddream3.chatgpt.site/?lang=en) · [Interactive tutorial](https://wanzhengyan.github.io/Jinzhou-Ramparts/play.html?city=jinzhou&era=0&lang=en&tutorial=1) · [简体中文](README.zh-CN.md)

![An illustrated Chinese gatehouse overlooking a river and an arched stone bridge](assets/ramparts-landscape.webp)

## Explore the seven eras

**Hangzhou** · [Firelight](https://wanzhengyan.github.io/Jinzhou-Ramparts/?lang=en&era=0&view=hangzhou) · [Winter frontier](https://wanzhengyan.github.io/Jinzhou-Ramparts/?lang=en&era=2&view=hangzhou) · [Lantern market](https://wanzhengyan.github.io/Jinzhou-Ramparts/?lang=en&era=3&view=hangzhou) · [Aurora city](https://wanzhengyan.github.io/Jinzhou-Ramparts/?lang=en&era=6&view=hangzhou)

On the homepage, tap a city thumbnail and choose an era to preview its battlefield, even if that mission is still locked. Compare the roads into the same city across eras, or look at all six cities in one period. The blueprint collection shows the defenses you own and where to earn the rest.

| Era | Fortress | Battlefield landscape |
| --- | --- | --- |
| Prehistory | Village Stockade | Hearthlands |
| Shang–Zhou | Rammed-Earth Wall | Harvest terraces |
| Qin–Han | Frontier Gate | Snowbound frontier |
| Tang–Song | Gatehouse Towers | Lantern market |
| Ming–Qing | Brick Barbican | Vermilion streets |
| Modern | Concrete Stronghold | Riverside transit |
| Future | Orbital Citadel | Aurora city |

## Play the campaign

1. Start at **Prehistoric Jinzhou**. In each era, defend **Jinzhou → Xi’an → Chengdu → Hangzhou → Nanjing → Beijing**. Clearing all six cities opens Jinzhou in the next era. Easy, Normal and Hard share stage access and blueprint rewards.
2. Read the scouting report before you build. Each stage has five waves and up to four approach routes. Hard sends more enemies with greater combined health and more troops marching abreast. Check the wave and route counts to decide where to place your first tower and garrison.
3. Select a free site, build, then start the first wave. Kills pay immediately. You can build, upgrade or sell during combat. Once a wave clears, there are nine seconds to regroup. Call the next wave early to collect one extra coin for each remaining second, rounded up.
4. Survive the fifth wave with at least one of the gate’s 15 health points. Finish with all 15 for three stars, or with at least eight for two. The game records victories, best gate health and stars separately for each difficulty.

### Field controls

| Action | Mouse, touch or keyboard |
| --- | --- |
| Build or upgrade | Select a site to see its available defenses and costs. Select a finished defense to upgrade or sell it. |
| Inspect the map | Use the magnifier to change the view, drag empty ground to pan, or tap the overview to jump to an entrance. |
| Rally a camp | Drag a guard, rider or rally flag to the highlighted road. Alternatively, select the camp, choose **Move troops**, then select the destination. |
| Place a rally with the keyboard | With the rally order active, use the arrow keys to move the marker and **R** to cycle reachable routes. **Enter** confirms and **Esc** cancels. |
| Start or call a wave | Use the battle button or press **N** before battle or during an intermission. |
| Pause or change speed | **Space** pauses or resumes. **+** and **−** cycle through 1×, 2× and 4×. |

A garrison starts with three guards and can grow to five. A cavalry camp starts with two riders and can grow to three. Moving a company releases its current opponents. The new rally point survives camp upgrades and guard respawns. Once you earn the Infirmary, select a garrison or cavalry camp to add a medical wing on the same site.

## Blueprint collection

A first victory at the listed stage grants a permanent blueprint. Each reward is usable in the next mission. When replaying an earlier era, the build menu shows designs eligible for that period.

| First clear | Blueprint | What it does |
| --- | --- | --- |
| Starter | Watchtower · Garrison | Pick off single targets and hold enemies on the road. |
| Prehistory · Jinzhou | Artillery | Damage a group around the impact. |
| Prehistory · Xi’an | Fire Tower | Ignite targets for ongoing damage. |
| Prehistory · Beijing | War Drum | Speed up nearby ranged towers. |
| Shang–Zhou · Xi’an | Cavalry Camp | Send riders with a longer interception reach. |
| Shang–Zhou · Beijing | Ballista | Pierce enemies in a straight line. |
| Qin–Han · Chengdu | Frost Tower | Slow passing enemies. |
| Qin–Han · Nanjing | Infirmary | Attach to a camp and heal nearby guards. |
| Tang–Song · Xi’an | Repeater | Fire a rapid burst, then reload. |
| Tang–Song · Hangzhou | Volley Tower | Hit several different targets at once. |
| Ming–Qing · Xi’an | Mint | Earn bonus coins from nearby kills. |
| Ming–Qing · Chengdu | Storm Tower | Chain lightning between nearby enemies. |
| Modern · Jinzhou | Signal Beacon | Mark an enemy to amplify incoming damage. |
| Modern · Xi’an | Drone Station | Launch a long-range attack that hits on arrival. |
| Modern · Beijing | Laser Tower | Build up beam damage while tracking one target. |
| Future · Jinzhou | EMP Tower | Briefly stun a group with a pulse. |
| Future · Chengdu | Gravity Tower | Leave a field that slows and damages enemies inside. |

## Saves and releases

Campaign progress is saved in this browser for the site you played on. Return to the same URL and browser profile to continue. The GitHub Pages and original game sites have separate saves. Older saves retain earned blueprints and previously opened stages. Scored wins from the single-difficulty game count as Normal. The tutorial runs in its own practice battle and returns you to your mission.

| Public version | Changes |
| --- | --- |
| v1 | Original public campaign with six cities, six eras, twelve blueprints and three difficulty settings. The archived numbers 001–200 identify internal balance revisions. |
| v2 | Split roads, five distinct waves with early calls, larger garrisons, camp medical wings and a revised battle interface. |
| v3 | The Future era expanded the campaign to 42 stages. Six additional defenses arrived across Tang–Song, Ming–Qing, Modern and Future. The homepage gained a blueprint collection. |
| **v4** | Seven illustrated battlefield environments with period lighting and an interactive city-and-era preview. v4 uses the v3 combat balance. |

## Run locally

Serve the repository root with Python 3 and open the local game. The browser client uses native JavaScript modules and Canvas. There are no packages to install. [Open localhost:8000](http://localhost:8000/)

```sh
python3 -m http.server 8000
```

Run the game tests and the campaign balance replay with Node.js 20 or newer. The final command inspects the three difficulty settings for Future Beijing. [Balance methods and recorded results](docs/balance.md)

```sh
node --test
node scripts/balance/run.mjs verify
node scripts/balance/run.mjs inspect beijing-6
```

## Credits

Ramparts of China is an original game developed in the **wanzhengyan/Jinzhou-Ramparts** project. Its city maps, fortress models, landscapes and defense designs draw on Chinese architectural history. The Future chapter imagines a seventh era. The early fortress concept sheet shows how the historical gate designs began. [Project and contributors](https://github.com/wanzhengyan/Jinzhou-Ramparts) · [Fortress concept art](assets/fortress-eras.webp)
