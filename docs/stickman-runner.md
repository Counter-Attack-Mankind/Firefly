# 疾速天际 · 沙虫追逐与机关挑战

在项目根目录运行 `pnpm dev`，打开 `/games/stickman/`。在选角页点「连跳」或「下铲」可以试动作。试动作不会消耗能量或启动计分。

![六名角色的服装与跑姿](images/stickman/runners.jpg)

| 角色 | 造型和动作 |
| --- | --- |
| LSJ · 霓虹信使 | 反戴帽、连帽衫和薄底跑鞋，摆臂时围巾随步频飘动 |
| PDH · 重装工长 | 安全帽、反光背心、护膝和工靴，重心偏低，落脚停留更久 |
| JS · 鎏金绅士 | 礼帽、燕尾服、条纹长裤和皮鞋，高抬腿，二段跳时散出金币光点 |
| WD · 竹影行客 | 斗笠、交领长衫、绑腿和布靴，压身跨步，袖摆随手臂转动 |
| LJW · 云端飞行员 | 飞行帽、护目镜、背包和推进靴，前倾疾跑，冲刺时伸臂飞行 |
| CSY · 赤焰飞人 | [下铲蓄力](images/stickman/csy-slide.png)时拖出红色火尾，满能量后火焰随双脚摆动，[第三跳](images/stickman/csy-burst.png)向下喷射 |

服装和四肢的比例只影响绘制。六名角色共用常规碰撞体、重力和起跳速度。选角页的 CSY 可直接演示三段跳，正式跑酷时需先在地面下铲充能。

## 追逐战

战鼓和晶核随路面移动，教学中的 BOSS 动作也按正常速度运行。

- [直升机](images/stickman/chase-jet.png)会先后发射两枚导弹。低弹先到就起跳后按住下铲，高弹先到就下铲后松开并跳起。
- [年兽](images/stickman/chase-drums.png)的三面鼓要连续跳起、下铲。中途落到地面会失去本轮鞭炮，追逐继续。
- [沙暴](images/stickman/chase-storm.png)到来前有两秒预警，进入后显示剩余时间。背景中的木乃伊、城市客机、故宫飞鹤和秘境流星没有碰撞判定。

## 沙虫战

先躲避沙下伏击和熔岩吐息，再击破第一颗晶核。沙虫进入狂怒后会加入刃鳍连潮和巨口冲天。两颗都击破才能转场，漏踩会重来当前阶段的招式。

| 招式 | 操作 |
| --- | --- |
| 沙下伏击 | 地面蓄力条变绿后跳一次，越过虫口 |
| [巨口冲天](images/stickman/chase-rise.png) | 按[地面提示](images/stickman/chase-cue.png)起跳，等第二次提示再跳一次 |
| 熔岩吐息 | 橙色弹道亮起后按住下铲，等熔岩弹飞过头顶 |
| 刃鳍连潮 | 看两次提示分别起跳和空中再跳，越过整排刃鳍 |
| 晶核反踏 | 起跳后点一下下铲。看到青色瞄准线后等待落下，命中时自动弹起 |

![反踏瞄准晶核](images/stickman/boss-core.png)

## 三种机关

| 地图 | 机关 | 操作 |
| --- | --- | --- |
| 城市 | [交错电网](images/stickman/grid.png) | 跳过蓝色矮网，下铲穿过红色高网。同一场景内两种顺序交替出现 |
| 故宫 | [鸣锣开闸](images/stickman/gong.png) | 跳起碰响金锣，铜锣响后闸门上升 |
| 沙漠 | [流沙风廊](images/stickman/wind.png) | 从流沙边缘起跳，人物进入蓝色区域后再按一次跳跃。按键时的位置决定是否借到风 |

每次完成机关可获得 80 基础分，按角色当前倍率结算。惊险！奖励为 50 基础分。

流沙风廊必须借风才能通过。提前连跳、携带护盾或跳得足够高都无法代替蓝区内的空中跳跃。已经激活的复活扇会给玩家一次重试机会。遇到风廊时秘境和飞行冲刺会保留能量，过关后即可使用。

[悬空高桥](images/stickman/routes.png)下方没有落脚点。看见箭头后跳上桥面，跨过桥上的路障，再从另一端落地。教学模式第 8 个动作可以练习上桥。

## 练习和测试

- 空格、W、↑ 或点击画面跳跃。按住 S 或 ↓ 下铲。手机可用屏幕两侧的动作键，亮框提示下一步操作。
- 选「教学模式」依次练习 29 个动作，失败时回溯到当前动作。教学和开发者测试都不会提交排行榜。
- [开发者模式](images/stickman/developer-mode.png)可以直接选择地图、BOSS 或机关。初速、快速、极速对应每个物理帧 6.6、10、13.5 像素，物理模拟按每秒 60 帧计算。改变起跑速度不会加速 BOSS 的预警倒计时。
- F2 打开测试菜单。R 重测当前场景。Esc 或 P 暂停，继续时倒计时 3 秒。回到选角后正式游戏仍以初速开始。
- 在根目录运行 `node scripts/stickman-smoke.mjs` 检查跑姿、连续教学、回溯、炮弹间隔、机关和沙虫战。脚本用 Node 内置模块运行游戏逻辑，画面、音频、按键和触控另在浏览器验证。

## 排行榜验证

[本周排行](images/stickman/chase-ranks.png)按北京时间周一零点划分，[总排行](images/stickman/chase-mobile.png)保留历史成绩。任一榜单有机会进入前十即可提交，教学和开发者模式除外。分数相同时先取得成绩的玩家在前。旧记录缺失的角色显示为「未记录」，没有日期的旧本机成绩只参与总榜。首次访问新接口时自动为原表添加可空的 `character` 列。

Astro 输出静态页面到 `dist`。Cloudflare Workers 使用根目录的 `wrangler.jsonc`，将 `src/worker.ts`、静态资源 `ASSETS` 和 D1 数据库 `DB` 一起部署。仅发布静态文件时，游戏仍可游玩，榜单回退到本机。普通 `pnpm dev` 也使用本机榜。

1. 运行 `pnpm build`，再运行 `node scripts/stickman-leaderboard-smoke.mjs`。脚本在临时本地 D1 验证读写、分数校验、前十名和游戏页面。
2. 用 `pnpm exec wrangler dev --local` 打开本地站点的 `/games/stickman/`。正常跑完一局，提交昵称后刷新页面，检查[结算和侧栏](images/stickman/leaderboard-local.png)的成绩。
3. 部署预检可运行 `pnpm exec wrangler deploy --dry-run`。核对输出包含 Worker、`DB` 和 `ASSETS`。部署后访问 `/api/stickman-leaderboard` 应返回含有 `entries` 和 `weekly` 数组的 JSON。若返回 404，检查域名路由和部署入口。若返回 503 且提示缺少数据库，检查 D1 绑定。

## 素材

原有角色头像、宠物与技能图保留在游戏资源目录。服装、鞋帽和关节动画见 [runners.js](../public/game-assets/stickman/js/runners.js)。新音效由 Sound 生成，在 [audio 目录](../public/game-assets/stickman/audio/)中使用 `sandrun`、`tremor`、`burst`、`maw`、`crystal`、`grid`、`gong` 和 `wind` 八个 MP3。

沙虫的头部、甲片、熔岩弹和刃鳍使用内置图像生成工具生成的透明图集，已转换为 [public/game-assets/stickman/art/dune-worm.webp](../public/game-assets/stickman/art/dune-worm.webp)。[worm-art.js](../public/game-assets/stickman/js/worm-art.js) 分别控制各节位置、旋转和特效。

<details>
<summary>沙虫图集的完整生成提示词</summary>

Create ONE game-ready transparent SQUARE sprite atlas for an original desert sandworm boss in a polished 2D side-scrolling action arcade game. Exactly four chunky illustrated isolated cutouts arranged in an invisible 2 by 2 equally-sized grid. Each centered strictly INSIDE its own quadrant with at least 6% clear transparent padding on each side of each cell. Each object is a separate modular part, no touching, no horizontal or vertical dividing lines. No labels, no text, no numerals, no icons or panels, no background, no cast shadows or ground, no dust or particles. Crisp dark ink outside contours, high-contrast hand-painted cel shading, golden rim light from above. Cohesive obsidian indigo-black chitin, sandstone bronze armored plates with molten amber-orange glowing fissures and small turquoise crystal accents. Bold simple shapes that read at 80 pixels. TOP LEFT: only the giant armored HEAD of a ferocious burrowing sandworm, side view facing RIGHT with a little three quarter turn toward viewer to reveal a circular gaping maw, multiple hooked ivory mandibles curving around a fire-orange glowing round throat surrounded by razor teeth, fierce small cyan eye. Cropped to a compact rounded head with a neck socket at left, NO body, no tongue, no neck extension. TOP RIGHT: a single chunky overlaid armored ring SEGMENT of the worm body in side view (to be repeated in a horizontal chain behind head). A tall roughly oval protective broad obsidian carapace scale with bronze ridge, swept-back dorsal hook pointing to the upper left, amber glowing seam and small cyan gem on its side; no holes or face, like a spined armadillo scale. BOTTOM LEFT: a SINGLE near-spherical jagged cracked volcanic BOULDER projectile, charcoal rock split by bright orange lava veins, angular, no trails or fiery particles. BOTTOM RIGHT: SINGLE tall, sharp dorsal FIN or blade spur emerging vertically UP from a wide flat base of dark indigo scales. Blade arcs subtly to left, sharp ivory-bronze edge, glowing amber fissures on black armor, bold crystalline shape. Keep each sprite fully visible, flat alpha silhouette all around, perfectly transparent empty space.

</details>
