// Each attack is timed in simulation milliseconds. The warning, artwork and
// damage all use the same geometry, independent of screen refresh rate.
const chasePatterns = {
  city: {
    name: "武装直升机", color: "#70edff",
    waves: ["rocket", "beam", "salvo", "rocket", "beam", "rocket", "reverse", "beam"]
  },
  maze: {
    name: "年兽", color: "#ffb168",
    waves: ["rift", "lion", "drum"]
  },
  desert: {
    name: "巨型沙虫", color: "#ffcf68",
    waves: ["eruption", "rock", "core"],
    enraged: ["fins", "rock", "surge", "core"],
    lessons: ["eruption", "rock", "fins", "surge", "core"]
  }
};
const chaseAttacks = {
  rocket: { name: "炮弹", flights: [700], w: rpgHitWidth, h: rpgHitHeight, lead: 1700 },
  salvo: { name: "先跳后铲", flights: [525, 525], lanes: [false, true], gap: 710, w: rpgHitWidth, h: rpgHitHeight, lead: 1550 },
  reverse: { name: "先铲后跳", flights: [525, 525], lanes: [true, false], gap: 570, w: rpgHitWidth, h: rpgHitHeight, lead: 1550 },
  beam: { name: "红外横扫", high: true, beam: true, h: 42, lead: 1450 },
  rift: { name: "踏岁地火", lead: 1850, cue: 420 },
  lion: { name: "焰狮扑击", high: true, lead: 1950, cue: 540 },
  drum: { name: "三鼓驱年", lead: 3100, recovery: 900 },
  ...wormAttacks
};
const bossArt = new Image();
bossArt.src = "art/bosses.png";

// Anchoring targets to the road keeps their motion in sync even as speed increases.
function chaseTargetX(attack, advanceMs = 0) {
  return player.x + (attack.spec.lead - advanceMs) * attack.pace * 0.06 - (state.scroll - attack.startScroll);
}

function startBossWave(boss) {
  const enraged = boss.pattern === chasePatterns.desert && boss.hp === 1;
  const waves = enraged ? boss.pattern.enraged : boss.pattern.waves;
  const type = boss.lessonType || waves[(boss.cleared - (boss.phaseStart ?? 0)) % waves.length];
  const spec = chaseAttacks[type];
  boss.attack = { type, spec, remaining: spec.lead, hit: false, pace: state.speed, startScroll: state.scroll };
  if (type === "drum") boss.attack.stomps = 0;
  if (type === "beam" && boss.cleared === 1 && !boss.lessonType) playChaseEffect("radio-laser");
  if (boss.pattern === chasePatterns.desert) {
    if (type === "core") playTone(530, 340, "sine", 0.07, 1390);
    else playChaseEffect("maw");
  } else if (boss.pattern === chasePatterns.maze) playChaseEffect("roar");
  else if (spec.flights) playCannonWarningSound();
  else playTone(spec.high ? 620 : 260, 150, "triangle", 0.07, spec.high ? 320 : 520);
}

function missileHeight(spec, lane) {
  return groundY - (spec.lanes?.[lane] ? 100 : 18);
}

function missileTime(attack, lane) {
  return attack.remaining + (attack.spec.gap || 0) * lane;
}

function volleyCue(attack) {
  const lane = attack.remaining < -115 ? 1 : 0;
  const high = attack.spec.lanes[lane];
  const time = missileTime(attack, lane);
  if (time < -100 || time > (high ? 435 : 415)) return "";
  if (high) return state.downPressed ? "" : "slide";
  return player.onGround ? "now" : "";
}

function launchMissiles(attack) {
  attack.spec.flights.forEach((flight, lane) => {
    if (missileTime(attack, lane) > flight || attack.origins?.[lane]) return;
    const heli = helicopterPose();
    const origin = { x: heli.x + 88, y: heli.y - 17 - lane * 39 };
    // Immutable origins keep the tutorial rewind snapshots independent.
    attack.origins = [...(attack.origins || []), origin];
    playChaseEffect("launch");
    if (!lane && attack.type === "salvo" && state.boss.cleared === 2 && !state.boss.lessonType) {
      playChaseEffect("radio-rockets");
    }
  });
}

function missileBoxes(attack) {
  const { spec } = attack;
  return (attack.origins || []).map((origin, lane) => {
    const t = 1 - missileTime(attack, lane) / spec.flights[lane];
    const u = Math.max(0, 1 - t / 0.55);
    const distance = origin.x - player.x;
    const target = missileHeight(spec, lane);
    const drop = target - origin.y;
    return {
      x: origin.x - distance * t - spec.w / 2,
      y: target - drop * u * u - spec.h / 2,
      pitch: -Math.atan2(2 * drop * u / 0.55, distance),
      w: spec.w, h: spec.h
    };
  });
}

// A late first jump still needs time to build height before the second impulse.
function secondJumpDue(attack) {
  return player.jumpsUsed === 1 && attack.remaining <= attack.spec.cue &&
    state.elapsed - state.lastJumpAt >= 175;
}

// Tutorials and touch controls share the same cue windows.
function bossActionCue(attack) {
  if (!attack || attack.hit) return "";
  if (state.boss.pattern === chasePatterns.desert) return wormCue(attack);
  if (attack.spec.lanes) return volleyCue(attack);
  if (attack.remaining <= 0) return "";
  const { type, spec: { high: slide } } = attack;
  if (type === "drum") {
    if (attack.missedAt != null || attack.stomps === drums.count) return "";
    if (player.jumpsUsed > 0 && !attack.plunge) return "plunge";
    return drumJumpDue(attack) ? "now" : "";
  }
  if (slide ? state.downPressed : !player.onGround) return "";
  return attack.remaining <= (attack.spec.cue ?? (slide ? 320 : 385)) ? "now" : "";
}

function bossHitboxes(attack) {
  if (!attack) return [];
  if (attack.spec.flights) return missileBoxes(attack);
  if (state.boss.pattern === chasePatterns.maze) return nianHitboxes(attack);
  if (state.boss.pattern === chasePatterns.desert) return wormHitboxes(attack);
  if (attack.remaining > 0 || attack.remaining <= -195) return [];
  return [beamBox(attack)];
}

function beamBox(attack) {
  const h = attack.spec.h;
  return { x: 0, y: groundY - 78 - h, w: helicopterPose().x + 19, h };
}

function bossRunX(pattern) {
  return canvas.width * (pattern === chasePatterns.city ? 0.4 : 0.47);
}

function updateBossChase(deltaMs, previousY) {
  if (!state.boss) {
    if (state.sceneTransitionPhase !== "none" || state.distance < state.nextSceneDistance) return;
    state.boss = {
      pattern: chasePatterns[getCurrentSceneTheme().id],
      phase: "drain", approach: 0, timer: 0, cleared: 0, attack: null
    };
    // Keep the two route-changing skills charged until the next scene.
    state.sceneTransitionPhase = "chase";
  }
  const boss = state.boss;
  if (boss.phase === "drain") {
    if (obstacles.length || cliffs.length || roads.length || cannonballs.length ||
        coins.length || powerups.length || !player.onGround ||
        state.elapsed < Math.max(state.sandstormWarningUntil, state.sandstormUntil)) return;
    boss.phase = "intro";
    if (boss.pattern === chasePatterns.maze) boss.hp = nianHealth;
    if (boss.pattern === chasePatterns.desert) boss.hp = wormSeals;
    setBossAudio(getCurrentSceneTheme().id);
    if (boss.pattern === chasePatterns.city) playChaseEffect("radio-tally");
    playTone(300, 480, "triangle", 0.085, 120);
    return;
  }
  boss.timer += deltaMs;
  const introMs = boss.lessonType ? 900 : 1550;
  const progress = boss.phase === "intro" ? Math.min(1, boss.timer / introMs) :
    boss.phase === "retreat" ? Math.max(0, 1 - boss.timer / 1300) : 1;
  boss.approach = progress * progress * (3 - 2 * progress);
  player.x = playerRunX + (bossRunX(boss.pattern) - playerRunX) * boss.approach;
  if (boss.phase === "intro") {
    if (boss.timer < introMs) return;
    boss.phase = "fight";
    boss.timer = 0;
    startBossWave(boss);
  }
  if (boss.phase === "retreat") {
    if (boss.timer >= 1300) boss.phase = "escaped";
    return;
  }
  const attack = boss.attack;
  if (!attack) {
    if (boss.timer >= 690) startBossWave(boss);
    return;
  }
  attack.remaining -= deltaMs;
  if (attack.type === "drum") {
    updateDrums(attack, previousY);
  }
  if (attack.type === "beam") {
    if (attack.remaining <= 940 && !attack.charging) {
      attack.charging = true;
      playChaseEffect("laser-charge");
    }
    if (attack.remaining <= 0 && !attack.fired) {
      attack.fired = true;
      playChaseEffect("laser-fire");
    }
  }
  if (attack.spec.flights) {
    launchMissiles(attack);
    // After the first missile clears the player, a shield hit cannot mask the second.
    if (attack.spec.lanes && attack.remaining < -115 && !attack.following) {
      attack.following = true;
      attack.hit = false;
    }
  }
  const nian = boss.pattern === chasePatterns.maze;
  const worm = boss.pattern === chasePatterns.desert;
  if (worm) updateWorm(attack, previousY);
  const boxes = bossHitboxes(attack);
  if (!attack.hit && !hasReviveInvincible() && boxes.some(box => isColliding(playerHitbox(), box))) {
    attack.hit = true;
    if (hasShield()) {
      consumeShield();
      playShieldBreakSound();
    } else if (!tryUseReviveFan()) {
      triggerGameOver();
      return;
    }
  }
  if (nian) updateFirecracker(boss, attack);
  if (attack.spec.firstCue && attack.remaining <= attack.spec.firstCue && !attack.firstCue) {
    attack.firstCue = true;
    playTone(590, 100, "sine", 0.08, 900);
  }
  const cueDue = attack.spec.firstCue ? bossActionCue(attack) === "second" :
    attack.remaining > 0 && attack.remaining <= (attack.spec.cue ?? 420);
  if (attack.type !== "drum" && cueDue && !attack.cued) {
    attack.cued = true;
    playTone(760, 90, "sine", 0.07, 1200);
  }
  if (attack.type === "rift" && attack.remaining <= 0 && !attack.erupted) {
    attack.erupted = true;
    playTone(128, 480, "triangle", 0.18, 32);
    playTone(286, 205, "sawtooth", 0.045, 48);
  }
  if (attack.following && !attack.followCue && volleyCue(attack)) {
    attack.followCue = true;
    playTone(880, 90, "sine", 0.07, 1340);
  }
  const recovery = attack.spec.recovery ?? (nian ? 1250 : 500);
  if (attack.remaining > -recovery) return;
  if (attack.spec.flights && boxes.some(box => box.x + box.w > -60)) return;
  if ((nian || attack.type === "core") && boss.lessonType && !attack.scored) {
    retryLesson();
    return;
  }
  boss.attack = null;
  boss.timer = 0;
  boss.cleared++;
  if (worm && attack.scored) boss.phaseStart = boss.cleared;
  if (boss.lessonType) {
    finishLesson();
    return;
  }
  if (nian || worm ? boss.hp === 0 : boss.cleared === boss.pattern.waves.length) {
    boss.phase = "retreat";
    if (boss.pattern === chasePatterns.city) playChaseEffect("radio-lost");
    setBossAudio(null);
    state.bossEscapes++;
    alarmAudio.pause();
    playTone(480, 380, "triangle", 0.09, 1280);
  }
}

function drawBossAttack(attack) {
  const { type, remaining, spec } = attack;
  if (state.boss.pattern === chasePatterns.maze) {
    drawNianAttack(attack);
    return;
  }
  if (spec.flights) {
    const boxes = missileBoxes(attack);
    spec.flights.forEach((_, lane) => {
      const box = boxes[lane];
      if (!box && (!lane || missileTime(attack, lane) <= 950)) drawCannonWarning(missileHeight(spec, lane));
      else if (box) drawRocket(box.x + box.w / 2, box.y + box.h / 2, box.pitch, !!spec.lanes);
    });
    return;
  }
  const { y, h } = beamBox(attack);
  drawInfrared(y, h, remaining);
}

function helicopterInstruction({ phase, attack }) {
  if (phase === "intro") return "追逐开始";
  if (phase === "retreat") return "逃脱成功";
  if (!attack) return "准备";
  const { spec, remaining } = attack;
  if (spec.lanes) {
    const lane = remaining < -115 ? 1 : 0;
    const high = spec.lanes[lane];
    if (missileTime(attack, lane) < -100) return "通过";
    if (volleyCue(attack)) return high ? "↓ 立刻下铲" : "↑ 现在跳";
    if (high && state.downPressed) return "↓ 保持下铲";
    if (!high && !player.onGround) return lane ? "跃过导弹" : "准备下铲";
    return spec.name + (spec.lanes[0] ? " ↓↑" : " ↑↓");
  }
  if (remaining < -195) return "通过";
  if (remaining <= 420) return spec.high ? "↓ 下铲" : "↑ 跳跃";
  return spec.name + (spec.high ? "  ↓" : "  ↑");
}

function drawBossStatus() {
  const boss = state.boss;
  if (!boss || boss.phase === "drain") return;
  if (boss.pattern === chasePatterns.maze) {
    drawNianStatus(boss);
    return;
  }
  if (boss.pattern === chasePatterns.desert) {
    drawWormStatus(boss);
    return;
  }
  const { phase, pattern, attack, cleared } = boss;
  const accent = attack ? (attack.spec.high ? "#ff8fa6" : "#ffce64") : pattern.color;
  const message = helicopterInstruction(boss);
  ctx.save();
  ctx.fillStyle = "#101327ee";
  ctx.beginPath();
  ctx.roundRect(16, 82, 320, 52, 14);
  ctx.fill();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = "#fff";
  ctx.font = "bold 17px Microsoft YaHei";
  ctx.fillText(pattern.name + "   " + cleared + " / " + pattern.waves.length, 31, 103, 158);
  ctx.textAlign = "right";
  ctx.fillStyle = accent;
  ctx.font = "bold 20px Microsoft YaHei";
  ctx.fillText(message, 321, 104, 124);
  ctx.fillStyle = "#ffffff30";
  ctx.fillRect(33, 121, 286, 4);
  ctx.fillStyle = accent;
  const ratio = attack ? 1 - Math.max(0, missileTime(attack, 1) / (attack.spec.lead + (attack.spec.gap || 0))) : phase === "retreat" ? 1 : 0;
  ctx.fillRect(33, 121, 286 * ratio, 4);
  ctx.restore();
}
