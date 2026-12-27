const lessons = [
  { type: "block", name: "路障", scene: "city", w: 56, h: 54 },
  { type: "lowbar", name: "低栏", scene: "city", w: lowbarVisualWidth, h: lowbarVisualHeight, slide: true },
  { type: "trafficGate", name: "道闸", scene: "city", w: 62, h: 72 },
  { type: "spikedMace", name: "摆锤", scene: "city", w: 116, h: 156, slide: true, swingRange: 56 },
  { type: "gap", name: "断桥", scene: "city", gap: 130 },
  { type: "rise", name: "跳上高台", scene: "city", gap: 108, to: stepHeight },
  { type: "fall", name: "跳下高台", scene: "city", gap: 132, from: stepHeight },
  { type: "fork", name: "悬空高桥", scene: "city" },
  { type: "lowShot", name: "低位炮弹", scene: "city", shot: true },
  { type: "highShot", name: "高位炮弹", scene: "city", shot: true, slide: true },
  courseChallenges.city,
  { type: "spike", name: "地刺", scene: "maze", w: 64, h: 50 },
  { type: "palaceGate", name: "宫门", scene: "maze", w: 144, h: lowbarVisualHeight, slide: true },
  { type: "lanternSwing", name: "摇摆灯笼", scene: "maze", w: 96, h: 116, slide: true, swingRange: 58 },
  courseChallenges.maze,
  { type: "pillar", name: "沙暴中的石柱", scene: "desert", w: 52, h: 90 },
  courseChallenges.desert,
  ...Object.entries(chasePatterns).flatMap(([scene, pattern]) =>
    (pattern.lessons ?? [...new Set(pattern.waves)]).map(type => ({
      type, scene, boss: true, name: pattern.name + " · " + chaseAttacks[type].name,
      slide: chaseAttacks[type].high
    })))
];

function startLesson(index, retry = false) {
  const lesson = lessons[index];
  const { type, scene, slide, w, h, from = 0, to = 0 } = lesson;
  const previous = state.tutorial;
  const continuing = retry ? previous.continuing :
    lesson.boss && previous?.lesson.boss && previous.lesson.scene === scene;
  const checkpoint = retry ? previous.checkpoint : { elapsed: state.elapsed, scroll: state.scroll };
  const practice = { lesson, index, checkpoint, continuing, feedback: "", timer: 0, history: [] };
  state.tutorial = practice;
  state.sceneIndex = sceneThemes.findIndex(theme => theme.id === scene);
  state.elapsed = checkpoint.elapsed;
  state.scroll = checkpoint.scroll;
  state.speed = 6.6;
  state.sandstormUntil = type === "pillar" ? state.elapsed + 5000 : 0;
  state.lastJumpAt = state.lastSlideAt = -Infinity;
  for (const items of [obstacles, cliffs, roads, cannonballs]) items.length = 0;
  // Keep the current stride, slide and dust on a successful handoff.
  if (!previous || retry) {
    state.downPressed = false;
    for (const items of [state.particles, state.sparks, state.skidMarks, state.flashes]) items.length = 0;
    Object.assign(player, {
      x: continuing ? bossRunX(chasePatterns[scene]) : playerRunX, y: playerGroundY - from,
      vy: 0, slideBlend: 0, jumpsUsed: 0, onGround: true, landRecover: 0
    });
  }
  alarmAudio.pause();
  state.boss = null;
  setBossAudio(lesson.boss ? scene : null);
  const x = canvas.width + 12;
  if (lesson.boss) {
    state.boss = {
      hp: scene === "maze" ? nianHealth - chasePatterns.maze.waves.indexOf(type) :
        scene === "desert" ? 1 : undefined,
      pattern: chasePatterns[scene], lessonType: type, phase: continuing ? "fight" : "intro",
      approach: continuing ? 1 : 0, timer: continuing ? 450 : 0, cleared: 0, attack: null
    };
  } else if (lesson.challenge) {
    practice.target = spawnChallenge(scene, x);
  } else if (lesson.shot) {
    state.nextCannonHigh = !!slide;
    addCannonball();
    practice.target = cannonballs[0];
  } else if (lesson.gap) {
    if (from) roads.push({ x: -40, w: x + 40, height: from });
    if (to) roads.push({ x: x + lesson.gap, w: 1450, height: to });
    practice.target = { x, w: lesson.gap, from, to };
    cliffs.push(practice.target);
  } else if (type === "fork") {
    practice.target = addHighBridge(x, 480);
  } else {
    practice.target = {
      type, x, w, h, y: slide ? 0 : groundY + 1 - h, sceneId: scene,
      swingRange: lesson.swingRange, phase: -state.elapsed * 0.004
    };
    obstacles.push(practice.target);
  }
}

function retryLesson() {
  const practice = state.tutorial;
  practice.feedback = "retry";
  practice.timer = 1250;
  state.downPressed = false;
  alarmAudio.pause();
  playTone(390, 360, "triangle", 0.07, 115);
}

function finishLesson() {
  const practice = state.tutorial;
  const acted = practice.lesson.slide ? state.lastSlideAt : state.lastJumpAt;
  if (acted < practice.checkpoint.elapsed || (practice.lesson.type === "wind" && practice.target.windAt == null)) {
    retryLesson();
    return;
  }
  practice.feedback = "pass";
  // Ease out of the completed slide so a held key cannot fast-fall the next jump.
  if (practice.lesson.slide || practice.lesson.challenge || ["drum", "core", "salvo", "reverse"].includes(practice.lesson.type)) state.downPressed = false;
  const next = lessons[practice.index + 1];
  practice.nextScene = next?.scene ?? sceneThemes[sceneOrder[0]].id;
  const leavingBoss = state.boss && practice.nextScene !== practice.lesson.scene;
  practice.timer = leavingBoss ? 1300 : 560;
  if (leavingBoss) {
    state.boss.phase = "retreat";
    state.boss.timer = 0;
  }
  practice.history.length = 0;
  playTone(630, 200, "triangle", 0.07, 1380);
}

function checkLessonPassed() {
  const { target, lesson } = state.tutorial;
  if (state.tutorial.feedback || !target || !player.onGround) return;
  const end = target.x + (lesson.shot ? target.hitW / 2 : target.w);
  if (end < player.x - 46) finishLesson();
}

function updateLessonFeedback(deltaMs) {
  const practice = state.tutorial;
  if (!practice.feedback) {
    // Rewind only the moving parts of this short action, including the projectile.
    const attack = state.boss?.attack;
    practice.history.push({
      elapsed: state.elapsed, scroll: state.scroll,
      player: { ...player }, targetX: practice.target?.x,
      challenge: practice.lesson.challenge ? { ...practice.target } : null,
      attack: attack && { ...attack }, approach: state.boss?.approach, hp: state.boss?.hp
    });
    return false;
  }
  practice.timer -= deltaMs;
  if (practice.feedback === "pass") {
    // Only the rewind takes over the simulation. A pass is a non-blocking cue.
    if (practice.timer <= 0 && player.onGround) {
      if (practice.index + 1 === lessons.length) {
        returnToMainMenu();
        return true;
      }
      startLesson(practice.index + 1);
    }
    return false;
  }
  if (practice.timer < 700) {
    const frames = practice.history;
    const frame = frames[Math.max(0, Math.floor(practice.timer / 700 * frames.length))];
    if (frame) {
      advanceTerrain(frame.scroll - state.scroll);
      state.scroll = frame.scroll;
      state.elapsed = frame.elapsed;
      Object.assign(player, frame.player);
      if (frame.challenge) Object.assign(practice.target, frame.challenge);
      else if (practice.target) practice.target.x = frame.targetX;
      if (state.boss) {
        state.boss.attack = frame.attack;
        state.boss.approach = frame.approach;
        state.boss.hp = frame.hp;
      }
      if (practice.lesson.shot) {
        practice.target.warning = state.elapsed - practice.target.spawnTime <= 1000;
      }
      state.particles.length = state.sparks.length = state.skidMarks.length = state.flashes.length = 0;
    }
  }
  if (practice.timer <= 0) startLesson(practice.index, true);
  return true;
}

// All cues use simulation time until contact. Slowing only the fixed-step clock
// preserves the real jump arcs, contact windows and required clearance.
function lessonCue() {
  const { lesson, target } = state.tutorial;
  const { slide, type } = lesson;
  if (lesson.challenge) return challengeCue(target);
  if (lesson.boss) return bossActionCue(state.boss?.attack);
  if (slide ? state.downPressed : !player.onGround) return "";
  if (target.warning || target.x + target.w < player.x - 20) return "";
  const frames = (target.x - player.x) / (target.speed || state.speed);
  if (lesson.gap) return frames <= (lesson.from ? 11 : 12) ? "now" : "";
  if (type === "fork") return bridgeJumpDue(target) ? "now" : "";
  const lead = slide ? 20 : 21;
  return frames <= lead && frames > -4 ? "now" : "";
}

function lessonRate(deltaMs) {
  const practice = state.tutorial;
  if (!practice || practice.feedback || practice.lesson.boss) return 1;
  const goal = lessonCue() ? 0.32 : 1;
  const rate = practice.rate ?? 1;
  practice.rate = rate + (goal - rate) * (1 - Math.exp(-deltaMs / 55));
  return practice.rate;
}

function drawLessonArrow() {
  const { feedback, lesson } = state.tutorial;
  if (feedback || !lessonCue()) return;
  const pulse = Math.sin(state.elapsed * 0.03);
  ctx.save();
  ctx.translate(player.x - 74, Math.max(103, player.y - 96) + 5 * pulse);
  ctx.fillStyle = "#111630e8";
  ctx.strokeStyle = "#69ffda";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (lesson.slide || ["slide", "plunge"].includes(lessonCue())) ctx.rotate(Math.PI);
  ctx.fillStyle = "#69ffda";
  ctx.fill(new Path2D("M0 -16 L15 0 H6 V14 H-6 V0 H-15 Z"));
  ctx.restore();
}

function updateTutorialPanel() {
  const practice = state.tutorial;
  document.body.classList.toggle("training", !!practice);
  if (!practice) return;
  const { index, lesson, feedback } = practice;
  const cue = lessonCue();
  const touch = state.mobileControls;
  let hint = lesson.slide ? (touch ? "↓ 按住下铲" : "↓ 按住 S 或 ↓") :
    (touch ? "↑ 点跳跃" : "↑ 按空格或点击画面");
  if (lesson.type === "fork") hint = practice.target.x > player.x ? "下方悬空，跳上高桥" : "沿高桥跑到对岸";
  if (!lesson.slide && !player.onGround) hint = "等待落地";
  if (lesson.type === "surge" || lesson.type === "fins") {
    if (player.jumpsUsed === 1) hint = "等第二个箭头亮起";
    else if (player.jumpsUsed === 2 || state.boss.attack?.remaining <= 0) hint = "已二连跳，等待落地";
    else hint = "↑↑ 起跳后在空中再跳";
  }
  if (lesson.slide && state.downPressed) hint = "↓ 保持下铲，直到通过";
  if (!cue && !state.downPressed && player.onGround && state.lastJumpAt === -Infinity && !lesson.slide &&
      lesson.type !== "surge" && lesson.type !== "fork") {
    hint = touch ? "等 ↑ 亮起后点跳跃" : "等 ↑ 亮起后按空格或点击";
  }
  if (cue === "first") hint = "↑ 现在起跳";
  else if (cue === "second") hint = "↑ 再跳一次！";
  else if (cue) hint = lesson.type === "fork" ? "↑ 现在跳上高桥" : "现在 " + hint;
  if (lesson.type === "salvo" || lesson.type === "reverse") {
    hint = state.boss.attack ? helicopterInstruction(state.boss) : chaseAttacks[lesson.type].name;
  }
  if (lesson.type === "drum") {
    const attack = state.boss?.attack;
    hint = attack?.missedAt != null ? "漏踩无鞭炮，练习再来一次" :
      cue === "plunge" ? "↓ 立刻下铲，快速落鼓" :
      cue ? "↑ 跳上第 " + (attack.stomps + 1) + " 面鼓，紧接下铲" : "跳起后马上下铲，连踩三鼓";
  }
  if (lesson.challenge) hint = challengeHint(practice.target);
  if (lesson.type === "rift") hint = cue ? "↑ 现在跳接鞭炮" : "两侧火线合拢时起跳";
  if (lesson.type === "lion") hint = cue ? "↓ 现在按住下铲" : "红线预警，按住下铲接鞭炮";
  if (lesson.type === "eruption") hint = cue ? "↑ 起跳，越过虫口" : "等地面蓄力条变绿起跳";
  if (lesson.type === "rock") hint = state.downPressed ? "保持下铲，等熔岩弹飞过" :
    cue ? "↓ 现在下铲" : "看准橙色弹道，准备下铲";
  if (lesson.type === "core") {
    const attack = state.boss?.attack;
    hint = attack?.scored ? "晶核击碎！沙虫正在撤退" :
      cue === "plunge" ? "↓ 现在下铲，踏碎晶核" :
      cue ? "↑ 起跳，紧接下铲" : attack?.plunge ? "已准备反踏" : "踩碎青色晶核，跳起接下铲";
  }
  if (state.boss?.attack?.toss) hint = state.boss.attack.scored ? "命中年兽，扣一格血" : "接住了！自动回掷";
  if (lesson.type === "lion" && state.boss?.attack?.toss && state.boss.attack.remaining > -160) hint = "↓ 保持下铲，等火狮通过";
  if (feedback === "retry") hint = "↶ 重试  " + (["surge", "fins"].includes(lesson.type) ? "↑ 等第二次提示再跳" :
    lesson.slide ? "↓ 提前按住，过后再松" : "↑ 等提示亮起再跳");
  if (feedback === "retry" && chaseAttacks[lesson.type]?.lanes) hint = "↶ 重试  " + chaseAttacks[lesson.type].name + "，跟随两次箭头";
  if (feedback === "retry" && lesson.type === "drum") hint = "↶ 重试  起跳接下铲，连续三次";
  if (feedback === "retry" && lesson.type === "fork") hint = "↶ 桥下是深坑，看到箭头跳上高桥";
  if (feedback === "retry" && lesson.type === "core") hint = "↶ 重试  空中按下铲，对准青色晶核";
  if (feedback === "retry" && lesson.challenge) {
    hint = "↶ 重试  " + ({ grid: "先跳过矮网，再按住下铲", gong: "起跳碰响金锣才能开闸", wind: "进入蓝色区域后再跳一次" })[lesson.type];
  }
  if (feedback === "pass") hint = index + 1 === lessons.length ? "✓ 教学完成，返回主页" : "✓ 通过";
  const label = document.getElementById("lessonName");
  const text = (index + 1) + " / " + lessons.length + "　" + lesson.name;
  if (label.textContent !== text) label.textContent = text;
  const action = document.getElementById("lessonHint");
  if (action.textContent !== hint) action.textContent = hint;
  const status = feedback || (cue ? "now" : "");
  if (action.dataset.cue !== status) action.dataset.cue = status;
}
