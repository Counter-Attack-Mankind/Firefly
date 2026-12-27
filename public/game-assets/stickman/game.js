// 游戏逻辑已按职责拆分到 js/ 目录，index.html 会按下面的顺序加载：
// 1. config.js   - DOM、常量、资源路径和全局资源对象
// 2. storage.js  - 最高分读取与保存
// 3. state.js    - 游戏状态、玩家、实体数组和背景对象
// 4. audio.js    - 音频解锁、音效播放
// 5. actions.js  - 重开、跳跃、护盾等玩家动作
// 6. spawners.js / terrain.js - 障碍、金币、炮弹、分叉道路和断层
// 7. effects.js / drawing.js - 粒子、通用矢量图形和操作提示
// 8. worm.js / boss.js / nian.js 及对应的 *-art.js - 追逐战和招式演出
// 9. challenges.js / challenge-art.js - 城市、故宫、沙漠的组合机关
// 10. tutorial.js / update.js - 动作教学、回溯、物理与碰撞
// 11. runners.js / skyline.js / course-art.js / render.js - 角色动作、场景与绘制
// 12. leaderboard.js / pause.js / developer.js / app.js - 战报、暂停、测试入口与主循环
