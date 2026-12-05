# Ramparts of China

A bilingual browser tower defense campaign set in six Chinese cities. Begin with a watchtower and an infantry garrison at the timber gate in Jinzhou. Win sieges to learn new buildings, enter later eras and reach Beijing.

**[Play the campaign](https://ramparts-of-china.gifteddream3.chatgpt.site/?lang=en)** · [Interactive tutorial](https://ramparts-of-china.gifteddream3.chatgpt.site/play.html?city=jinzhou&era=0&lang=en&tutorial=1) · [简体中文](README.zh-CN.md)

![A Chinese gatehouse overlooking a river and a stone bridge.](assets/ramparts-landscape.webp)

## The campaign

Each city has six separate stages, from Prehistory through Shang–Zhou, Qin–Han, Tang–Song, Ming–Qing and the modern era. Start a siege once. While enemies are moving, use their bounties to build, upgrade or sell. Keep the gate standing until the last enemy has left the road. Victory opens the next era. A modern-era victory opens the next city.

| Chapter | Battlefield | How its attackers fight |
| --- | --- | --- |
| 1 · Jinzhou | Liaoxi Pass | A mix of attackers teaches coverage across two bends. |
| 2 · Xi’an | Loess Terraces | Heavy columns give your towers extended targets on the switchbacks. |
| 3 · Chengdu | Bamboo Switchbacks | Fast runners exploit gaps in coverage. |
| 4 · Hangzhou | Lake Causeway | Groups bunch up on the lakeshore, rewarding area damage. |
| 5 · Nanjing | Riverbank Ramparts | Captains and escorts share a return bend. |
| 6 · Beijing | Capital Gate Road | Mixed elite formations test the whole defense. |

The campaign map shows your next stage. Revisit any cleared stage to improve your result. Progress is stored in the current browser. The bilingual interactive tutorial runs in a separate practice battle and returns you to your mission.

## The twelve defenses

Blueprints stay in your campaign collection after you earn them. Some buildings also require the local city to reach their era. The construction menu shows each building’s unlock requirement.

| Defense | Role |
| --- | --- |
| Watchtower | Shoots single targets rapidly. |
| Infantry garrison | Sends guards onto the road to hold enemies. |
| Artillery | Deals splash damage to clusters. |
| Ballista | Pierces multiple enemies in line. |
| Fire tower | Burns enemies as they move. |
| War drum | Raises the attack speed of nearby ranged towers. |
| Cavalry camp | Fields a rider with a longer interception reach. |
| Mint | Earns extra funds on nearby kills. |
| Frost tower | Slows targets for nearby defenses. |
| Volley tower | Fires at multiple targets at once. |
| Infirmary | Restores health to nearby guards. |
| Beacon | Marks an enemy so subsequent hits deal more damage. |

[Six eras of fortress artwork](assets/fortress-eras.webp). The cities inspire the scenery. Routes, sieges and buildings are original game designs.

Old saves keep completed cities and the stages those cities open. New wins earn up to three stars for remaining gate health. The first victory in prehistoric Jinzhou earns artillery for Shang–Zhou. Clearing Shang–Zhou earns the ballista for Qin–Han.

[100 balance revisions and replay instructions](docs/balance.md)

## Run locally

From the repository root, run `python3 -m http.server 8000` and open [the game](http://localhost:8000/). Run the campaign and combat tests with `node --test` on Node.js 20 or later. The game has no npm dependencies.
