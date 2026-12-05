# 九州城防 · Ramparts of Jiuzhou

一座关城，六个时代。沿路建塔，派守军拦住来敌，守过十二波进攻。时代推进时，城门和已经建好的防御建筑会一起演变。

![六代城防概念图。上排为远古木寨、商周夯土城、秦汉边关，下排为唐宋城楼、明清砖城和现代堡垒。](assets/fortress-eras.webp)

## 开始游戏

将仓库下载到电脑，进入项目目录，运行下面的命令，然后在浏览器打开 <http://localhost:8000>。游戏使用原生 JavaScript 和 Canvas，无需安装前端依赖。

```sh
python3 -m http.server 8000
```

## 如何守城

- 点路旁的空位建塔。远射建筑集中攻击一个目标，重击建筑适合对付成群来敌，兵营会派守军到路上拦截。
- 准备好了就手动迎战。战斗挣得的钱可以建新塔，也可以升级已经建好的塔。
- 每守过两波就解锁下一个时代。从远古木寨出发，途经商周、秦汉、唐宋、明清，最后守卫现代关城。
- 敌人抵达城门会损耗城防。城防耗尽则失守，撑过第十二波即通关。

城防图采用统一视角，以历史建筑的轮廓和材料为美术灵感。战役、关城和时代更替均为原创游戏设定。

## In English

A Chinese-history-inspired tower defense game for desktop and mobile browsers. Place ranged towers and barracks along the road, invest your earnings, and defend the same pass as it evolves through six eras. Survive twelve waves to win.
