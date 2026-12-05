# Ramparts of China

A browser tower defense game set in six Chinese cities. Hold a mountain pass in Jinzhou, catch a rush on Hangzhou’s lake causeway, or defend the avenues of Beijing. Each city has its own road, building sites and a continuous stream of attackers. Every city can be played in English or Chinese.

**[Play in your browser](https://ramparts-of-china.gifteddream3.chatgpt.site/?lang=en)** · [Start the first mission](https://ramparts-of-china.gifteddream3.chatgpt.site/play.html?city=jinzhou&lang=en) · [Play the tutorial](https://ramparts-of-china.gifteddream3.chatgpt.site/play.html?city=jinzhou&lang=en&tutorial=1) · [简体中文](./README.zh-CN.md)

![An illustrated Chinese gatehouse overlooks a river and a stone bridge.](./assets/ramparts-landscape.webp)

## Choose a battlefield

All six cities are available from the start. A victory opens the next mission, or you can pick another city from the battlefield menu.

| City | Battlefield | What to watch for |
| --- | --- | --- |
| [Jinzhou](https://ramparts-of-china.gifteddream3.chatgpt.site/play.html?city=jinzhou&lang=en) | Liaoxi Pass | Cover both bends and save a garrison for the last captains. |
| [Xi’an](https://ramparts-of-china.gifteddream3.chatgpt.site/play.html?city=xian&lang=en) | Loess Terraces | Heavy columns double back past the same towers. |
| [Chengdu](https://ramparts-of-china.gifteddream3.chatgpt.site/play.html?city=chengdu&lang=en) | Bamboo Switchbacks | Fast runners can slip past a lone ranged tower. |
| [Hangzhou](https://ramparts-of-china.gifteddream3.chatgpt.site/play.html?city=hangzhou&lang=en) | Lake Causeway | Short bursts of enemies make good artillery targets. |
| [Nanjing](https://ramparts-of-china.gifteddream3.chatgpt.site/play.html?city=nanjing&lang=en) | Riverbank Ramparts | Captains and escorts share a long return bend. |
| [Beijing](https://ramparts-of-china.gifteddream3.chatgpt.site/play.html?city=beijing&lang=en) | Capital Gate Road | Mixed columns approach through three gate roads. |

## Hold the gate

Choose a roadside plot and compare seven defenses before spending your starting funds. Each fills a different role.

| Defense | Build cost | What it does |
| --- | ---: | --- |
| Watchtower | 45 | Fires quickly at one enemy. |
| Artillery | 70 | Hits a group around its target. |
| Garrison | 55 | Fields two infantry guards who can hold two enemies at once. |
| Fire tower | 65 | Sets a target alight for continued damage as it moves. |
| Frost tower | 55 | Slows a target so nearby defenses can attack it for longer. |
| War drum | 50 | Speeds up nearby ranged towers. Where drums overlap, the strongest bonus applies. |
| Cavalry camp | 70 | Fields one mounted defender to hold a tougher enemy. |

Select a building to inspect its attributes and compare its next upgrade. In Chengdu, try a frost tower before a bend and let guards catch the runners that get through. Start the siege once. Each kill pays immediately. Raiders and runners earn 6 funds, brutes earn 9 and captains earn 17. Select an empty plot to build or select an existing defense to upgrade while enemies are still on the road. The interactive tutorial takes you through your first tower, kill and mid-battle purchase.

Each mission spans prehistory, Shang–Zhou, Qin–Han, Tang–Song, Ming–Qing and the modern era. As the attack progresses, the city advances automatically and existing defenses grow stronger. Repel the last attackers with the gate still standing to win. You can switch languages during battle.

[View the six-era fortress illustration](./assets/fortress-eras.webp). The cities inspire the scenery. The routes, battles and journeys through time are original game designs.

## Run locally

From the repository root, start a static web server and open [the homepage](http://localhost:8000/) or [the game](http://localhost:8000/play.html).

```sh
python3 -m http.server 8000
```

Run the campaign tests with Node.js 20 or later. No npm dependencies are required.

```sh
node --test
```
