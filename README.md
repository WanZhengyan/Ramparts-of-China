# Ramparts of China

A browser tower defense game set in six Chinese cities. Hold a mountain pass in Jinzhou, catch a rush on Hangzhou’s lake causeway, or defend the avenues of Beijing. Each city has its own road, building sites and twelve enemy waves. Every city can be played in English or Chinese.

**[Play in your browser](https://ramparts-of-china.gifteddream3.chatgpt.site/?lang=en)** · [Start the first mission](https://ramparts-of-china.gifteddream3.chatgpt.site/play.html?city=jinzhou&lang=en) · [简体中文](./README.zh-CN.md)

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

Select a roadside site to build a watchtower, artillery tower or garrison. Watchtowers pick off single targets. Artillery hits groups. A garrison sends two guards into the road to buy the towers time. Start the next wave when you are ready. Spend the earnings on new sites or upgrade a tower in place.

Each mission spans prehistory, Shang–Zhou, Qin–Han, Tang–Song, Ming–Qing and the modern era. After every two waves you can advance, repair the gate and strengthen your existing defenses. Finish wave twelve with the gate standing to clear that city. Change the interface language during a wave without interrupting the battle.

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
