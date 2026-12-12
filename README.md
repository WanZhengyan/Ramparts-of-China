# Ramparts of China

**[Play in English](https://wanzhengyan.github.io/Jinzhou-Ramparts/?lang=en)** · [Interactive tutorial](https://wanzhengyan.github.io/Jinzhou-Ramparts/play.html?city=jinzhou&era=0&lang=en&tutorial=1) · [Release notes](https://wanzhengyan.github.io/Jinzhou-Ramparts/?lang=en#updates) · [简体中文](README.zh-CN.md)

![A Chinese gatehouse above a river and a stone bridge](assets/ramparts-landscape.webp)

## Campaign

Defend six cities in a single era, then return to Jinzhou in the next. The eras are Prehistory, Shang–Zhou, Qin–Han, Tang–Song, Ming–Qing and Modern. The route has **36 stages**, each with its own road, building sites, fortress model, scouting advice and attack schedule.

| Order in each era | City | What to watch for |
| --- | --- | --- |
| 1 | Jinzhou | Cover both sides of the bends near the pass. |
| 2 | Xi’an | Brutes spend a long time on the folded terrace road. |
| 3 | Chengdu | Fast runners exploit gaps between guards. |
| 4 | Hangzhou | Clustered infantry push along the causeway. |
| 5 | Nanjing | Captains arrive with escorts on the river road. |
| 6 | Beijing | Mixed columns test the last line of defense. |

Any win opens the next stage. Easy, Normal and Hard apply 68%, 100% and 140% enemy health respectively, rounded for each attacker. Read the actual total HP and arrival times in the scouting report. Stars, best remaining gate health and wins are tracked separately for each difficulty. All modes share blueprints and stage access.

Progress is saved in this browser for the current site. If you started on the [original game site](https://ramparts-of-china.gifteddream3.chatgpt.site/?lang=en), play there to keep using that save. GitHub Pages has a separate save. Older saves retain previously earned stages and blueprints. Scored victories from the single-difficulty game count as Normal. The interactive tutorial uses a separate practice battle and returns you to your mission.

## In battle

Start once. Five formations follow one another on one clock, even if attackers are still on the road. Between 101 and 287 enemies arrive over roughly 160–238 seconds at 1×. Spend kill bounties as you fight. Upgrade, sell or build on a free site. The gate must survive until the last enemy is gone.

Drag a soldier, rider or rally flag to the highlighted road within the camp's radius. You can also select a camp, choose **Move troops** and tap the road. With the map focused, use left/right to move along the road, up/down to change sides, Enter to confirm and Escape to cancel. A garrison moves its two guards together. Moving troops release their opponents and resume blocking when they arrive. The new position persists through upgrades and respawns.

The board uses an orthographic view, with shaded 3D geometry for gatehouses and unit details on illustrated terrain. View the six models side by side for any city in the [fortress gallery](https://wanzhengyan.github.io/Jinzhou-Ramparts/?lang=en#eras) or open the [concept illustration](assets/fortress-eras.webp). The routes, sieges and fortifications are original gameplay designs inspired by Chinese cities.

## Blueprints

| Defense | First clear required | Role |
| --- | --- | --- |
| Watchtower | Available at the start | Rapid single-target damage |
| Garrison | Available at the start | Two guards block enemies |
| Artillery | Prehistory · Jinzhou | Area damage |
| Fire Tower | Prehistory · Xi’an | Damage over time |
| War Drum | Prehistory · Beijing | Faster attacks for nearby towers |
| Cavalry Camp | Shang–Zhou · Xi’an | A mobile rider with greater reach |
| Ballista | Shang–Zhou · Beijing | Hits targets in a line |
| Frost Tower | Qin–Han · Chengdu | Slows the column |
| Infirmary | Qin–Han · Nanjing | Heals nearby troops |
| Volley Tower | Tang–Song · Hangzhou | Hits multiple targets |
| Mint | Ming–Qing · Xi’an | Bonus funds from nearby kills |
| Signal Beacon | Modern · Jinzhou | Marks a target for extra damage |

Each newly earned design is available in the following stage. When replaying earlier periods, the war drum, cavalry camp, volley tower and mint require at least Shang–Zhou. The ballista requires Qin–Han.

## Publishing

The [GitHub Pages site](https://wanzhengyan.github.io/Jinzhou-Ramparts/) serves the root of `gh-pages`. For a new game release, sync the top-level HTML, CSS and MJS files and the `assets/` directory from the tested `main` revision to `gh-pages`. Keep `.nojekyll` at the root. Verify the release banner and start a mission from the public site.

## Development and replay

Serve the repository root with `python3 -m http.server 8000` and open [the game](http://localhost:8000/). The browser game has no npm dependencies. Use Node.js 20 or newer to run `node --test`.

The live game uses **v200**. [Revisions 101–200](docs/balance.md) are 100 playable balance configurations tested across all 36 stages, three difficulties and three scripted strategies. This produced 32,400 measured outcomes, plus alternate-plan retries. Run `node scripts/balance/run.mjs verify` to replay the complete set. The [first 100 revisions](docs/balance-v001-100.md) retain their original engine and ledger.
