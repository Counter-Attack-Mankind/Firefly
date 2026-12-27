// The exposed plates are separate from the lethal attacks. A missed stomp
// leaves the seal intact and the worm dives for another pass.
const wormSeals = 2;
const wormAttacks = {
  eruption: { name: "沙下伏击", lead: 1750, cue: 390, breach: 123, duration: 205, recovery: 890 },
  surge: { name: "巨口冲天", lead: 1950, firstCue: 505, cue: 320, breach: 217, duration: 285, recovery: 1080 },
  rock: { name: "熔岩吐息", lead: 1650, cue: 510, high: true, flight: 405, recovery: 1190 },
  fins: { name: "刃鳍连潮", lead: 1840, firstCue: 485, cue: 130, recovery: 1420 },
  core: { name: "晶核反踏", lead: 1980, cue: 655, recovery: 975 }
};

function wormPose(boss) {
  const attack = boss.attack;
  const r = attack?.remaining;
  const t = state.elapsed / 1000;
  const dive = attack?.spec.breach
    ? smoothStep((1320 - r) / 475) * smoothStep((890 + r) / 420) : 0;
  const charge = attack?.type === "rock"
    ? smoothStep((1540 - r) / 560) * smoothStep((195 + r) / 600) : 0;
  const hit = attack?.scored ? Math.sin(Math.PI * smoothStep((state.elapsed - attack.hitAt) / 830)) : 0;
  const furious = !boss.lessonType && boss.hp === 1 && !attack?.scored;
  const surge = furious ? smoothStep(boss.timer / 580) * (1 - charge) : 0;
  const swim = Math.sin(t * 5.6) * (1 - surge) + Math.sin(t * 7.4) * surge;
  const collapse = boss.hp === 0 && attack?.scored
    ? smoothStep((state.elapsed - attack.hitAt - 325) / 750) : boss.hp === 0 ? 1 : 0;
  return {
    x: -115 + boss.approach * (300 + 23 * surge) + (1 - charge) * swim * 7 - hit * 64,
    y: groundY - 65 + (1 - charge) * (swim * 11 + dive * 175) - charge * 74 + collapse * 214,
    angle: (1 - charge) * (Math.cos(t * 5.6) * 0.11 + dive * 0.88) - hit * 0.55 + collapse * 1.1,
    dive, charge, hit, collapse, furious
  };
}

function wormRock(attack) {
  // The locked mouth is at (215, groundY - 117) on the release frame.
  const t = 1 - attack.remaining / attack.spec.flight;
  const x = 215 + (player.x - 215) * t;
  const arc = Math.max(0, Math.min(1, t));
  const y = groundY - 117 - 23 * Math.sin(Math.PI * arc);
  return { x, y };
}

function wormBreach(attack) {
  const age = -attack.remaining / attack.spec.duration;
  return age > 0 && age < 1 ? Math.sin(age * Math.PI) * attack.spec.breach : 0;
}

function wormFins(attack) {
  // The span exceeds one jump. Keep the trailing edge in the second jump's arc.
  const boxes = [];
  for (let i = 0; i < 5; i++) {
    const x = player.x + (attack.remaining + i * 116) * 0.62;
    if (x < -90 || x > canvas.width + 90) continue;
    const h = [78, 90, 104, 90, 78][i];
    boxes.push({ x: x - 24, y: groundY - h, w: 48, h });
  }
  return boxes;
}

function wormCoreX(attack) {
  return chaseTargetX(attack);
}

function coreReach(attack) {
  return 88 + (attack.pace - 6.6) * 9;
}

const wormCoreY = playerGroundY - 56;

function wormHitboxes(attack) {
  if (attack.spec.breach) {
    const h = wormBreach(attack);
    return h ? [{ x: player.x - 62, y: groundY - h, w: 124, h }] : [];
  }
  if (attack.type === "rock" && attack.remaining <= attack.spec.flight) {
    const rock = wormRock(attack);
    if (rock.x < canvas.width + 55) return [{ x: rock.x - 32, y: rock.y - 32, w: 64, h: 64 }];
  }
  if (attack.type === "fins") return wormFins(attack);
  return [];
}

function wormCue(attack) {
  const { type, spec, remaining } = attack;
  if (attack.scored || attack.hit) return "";
  if (type === "core") {
    if (remaining > spec.cue || remaining < -210) return "";
    if (!player.onGround && !attack.plunge) return "plunge";
    if (player.onGround && remaining >= 245) return "now";
    return "";
  }
  if (spec.firstCue) {
    if (player.onGround && remaining <= spec.firstCue && remaining > 150) return "first";
    if (secondJumpDue(attack) && remaining > -285) return "second";
    return "";
  }
  if (type === "rock") return remaining <= spec.cue && remaining > -115 && !state.downPressed ? "now" : "";
  return remaining <= spec.cue && remaining > 0 && player.onGround ? "now" : "";
}

function updateWorm(attack, previousY) {
  const { type, remaining, spec } = attack;
  if (type === "core") {
    // A mistimed plunge ends on landing. A second attempt needs a new tap.
    if (player.onGround) attack.plunge = false;
    if (attack.scored || !attack.plunge || previousY > wormCoreY ||
        player.y < wormCoreY || player.vy <= 0 || player.jumpsUsed === 0 ||
        Math.abs(wormCoreX(attack) - player.x) > coreReach(attack)) return;
    attack.scored = true;
    attack.hitAt = state.elapsed;
    attack.impactOffset = player.x - wormCoreX(attack);
    attack.plunge = false;
    state.boss.hp--;
    // Rebound just above the carapace and land back on the course.
    player.y = wormCoreY;
    player.vy = -10;
    player.jumpsUsed = 1;
    state.downPressed = false;
    playChaseEffect("crystal");
    if (!state.boss.hp) playChaseEffect("maw", 0.52, 0.75);
    playTone(174, 410, "triangle", 0.14, 47);
    return;
  }
  if (type === "rock" && remaining <= spec.flight && !attack.fired) {
    attack.fired = true;
    playChaseEffect("burst", 0.62, 1.35);
  }
  if (spec.breach) {
    if (!attack.rumbling && remaining <= 1500) {
      attack.rumbling = true;
      playChaseEffect("tremor");
    }
    if (!attack.erupted && remaining <= 0) {
      attack.erupted = true;
      playChaseEffect("burst", 0.76, spec.firstCue ? 0.78 : 1.08);
      playChaseEffect("maw", 0.52, spec.firstCue ? 0.9 : 1.24);
    }
  }
  if (type === "fins" && remaining <= 775 && !attack.rising) {
    attack.rising = true;
    playChaseEffect("burst", 0.58, 0.8);
  }
}

function wormInstruction(attack) {
  if (!attack) return "下铲击碎晶核";
  if (attack.scored) return "晶核击破！";
  const cue = wormCue(attack);
  if (cue === "plunge") return "↓ 下铲反踏";
  if (cue === "second") return "↑ 再跳一次";
  if (cue === "first") return "↑ 第一次跳";
  if (cue === "now") return attack.spec.high ? "↓ 按住下铲" : "↑ 现在起跳";
  const r = attack.remaining;
  if (attack.type === "core") {
    if (r < -235) return "错过 · 等下一轮";
    return attack.plunge ? "瞄准晶核" : "晶核反踏 ↑↓";
  }
  if (attack.type === "rock" && state.downPressed && r > -150) return "↓ 保持下铲";
  if (attack.spec.firstCue && r > -550) {
    if (player.jumpsUsed > 1) return "已二连跳";
    if (player.jumpsUsed === 1) return "准备再跳";
    return "准备二段跳";
  }
  if (r < -(attack.spec.duration ?? 210)) return "安全通过";
  return attack.spec.high ? "准备下铲" : player.onGround ? "准备起跳" : "越过虫口";
}
