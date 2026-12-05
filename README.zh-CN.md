# 九州城防

一款以六座中国城市为舞台的网页塔防游戏。你可以守锦州的山口、杭州的湖堤，也可以去北京守通往城门的大道。每座城的进军路线、建造点和敌军阵容都各有特色。官网和游戏都支持中英切换。

**[打开游戏官网](https://ramparts-of-china.gifteddream3.chatgpt.site/?lang=zh)** · [直接守卫锦州](https://ramparts-of-china.gifteddream3.chatgpt.site/play.html?city=jinzhou&lang=zh) · [新手教程](https://ramparts-of-china.gifteddream3.chatgpt.site/play.html?city=jinzhou&lang=zh&tutorial=1) · [English](./README.md)

![河畔的中国城楼与石桥。](./assets/ramparts-landscape.webp)

## 选择城市

六关从一开始就可以任选。通关后可以进入下一座城市，也可以从战场菜单换关。

| 城市 | 地图 | 守城提示 |
| --- | --- | --- |
| [锦州](https://ramparts-of-china.gifteddream3.chatgpt.site/play.html?city=jinzhou&lang=zh) | 辽西关道 | 哨塔照应两处弯道，后方留兵营拦住领队。 |
| [西安](https://ramparts-of-china.gifteddream3.chatgpt.site/play.html?city=xian&lang=zh) | 关中塬道 | 重兵沿塬道迂回，弯道内侧的塔可以打到两段路。 |
| [成都](https://ramparts-of-china.gifteddream3.chatgpt.site/play.html?city=chengdu&lang=zh) | 蜀地竹径 | 快兵容易冲过去，让守军把他们拦在哨塔射程内。 |
| [杭州](https://ramparts-of-china.gifteddream3.chatgpt.site/play.html?city=hangzhou&lang=zh) | 湖畔长堤 | 敌人一簇簇上堤，用重塔打密集队列。 |
| [南京](https://ramparts-of-china.gifteddream3.chatgpt.site/play.html?city=nanjing&lang=zh) | 江岸山城 | 领队与随从一起走回头弯，在弯道集中火力。 |
| [北京](https://ramparts-of-china.gifteddream3.chatgpt.site/play.html?city=beijing&lang=zh) | 京畿门道 | 混合兵种沿三段门道推进，鼓台可以照应多座塔。 |

## 如何守城

点路旁的地基，比较七种建筑后再花初始军资。

| 工事 | 军资 | 作用 |
| --- | ---: | --- |
| 哨塔 | 45 | 快速攻击单个敌人。 |
| 重塔 | 70 | 同时打击落点附近的一群敌人。 |
| 兵营 | 55 | 派出两名步兵，可以同时拦住两名敌人。 |
| 火攻台 | 65 | 点燃目标，敌人继续前进时也会受到灼烧伤害。 |
| 寒雾台 | 55 | 减慢目标的移动速度，为周围的塔争取输出时间。 |
| 战鼓台 | 50 | 加快附近远程塔的攻击速度。多座鼓台覆盖同一座塔时取最强加成。 |
| 骑营 | 70 | 派出一名骑兵，适合拦截较强的单个敌人。 |

点选建筑可查看属性和下一级的提升。在成都，可以试试在弯道前放寒雾台，再让守军堵住冲过来的快兵。开战后敌军持续进场，赏金在击杀时立即到账。普通兵和快兵各值 6 军资，重兵值 9，领队值 17。交战时点空地可建塔，点已有的建筑可升级。新手教程会带你建第一座塔、赚取击杀赏金，再在交战中增建工事。

每一关都从远古走到商周、秦汉、唐宋、明清和现代。时代随战斗进度自动推进，已有工事也会变强。最后一名敌人离场时城防仍大于零，这座城市就算守住了。交战时也能切换语言，战局会继续。

[查看六个时代的城防概念图](./assets/fortress-eras.webp)。城市为美术提供灵感，具体路线、战役和跨时代设定为原创游戏设计。

## 本地运行

进入项目目录后运行以下命令，打开[官网首页](http://localhost:8000/?lang=zh)或[游戏页面](http://localhost:8000/play.html?lang=zh)。

```sh
python3 -m http.server 8000
```

使用 Node.js 20 或更新版本运行战役测试，无需安装 npm 包。

```sh
node --test
```
