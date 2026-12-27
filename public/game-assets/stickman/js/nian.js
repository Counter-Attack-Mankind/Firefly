const nianHealth = 3;
const throwDuration = 480;
const drums = { count: 3, top: playerGroundY - 52, spacing: 705 };
const lionFlightMs = 390;

function drumX(attack, index) {
  return chaseTargetX(attack, (drums.count - 1 - index) * drums.spacing);
}

function drumReach(attack) {
  return 96 + (attack.pace - 6.6) * 8;
}

function drumJumpDue(attack) {
  if (attack.missedAt != null || attack.stomps >= drums.count || player.jumpsUsed > 0) return false;
  return drumX(attack, attack.stomps) - player.x <= attack.pace * (attack.stomps ? 41 : 39);
}

// One-way surfaces. Only a descending foot crossing the next drum counts.
function updateDrums(attack, previousY) {
  if (attack.missedAt != null) return;
  const next = attack.stomps;
  const over = index => Math.abs(drumX(attack, index) - player.x) <= drumReach(attack);
  const crossing = previousY <= drums.top && player.y >= drums.top && player.vy >= 0;
  const landing = crossing && next < drums.count && over(next) && player.jumpsUsed > 0;
  if (landing || (crossing && next > 0 && over(next - 1))) {
    if (landing) {
      attack.stomps++;
      attack.landedAt = state.elapsed;
      attack.plunge = false;
      player.landRecover = 1;
      playDrumHit(attack.stomps);
    }
    player.y = drums.top;
    player.vy = 0;
    player.onGround = true;
    player.jumpsUsed = 0;
    return;
  }
  if (next === drums.count) return;
  const missed = drumX(attack, next) < player.x - drumReach(attack);
  // Leaving a drum edge still allows a jump until the feet touch the road.
  const slipped = next > 0 && player.onGround && player.y > drums.top;
  if (missed || slipped) {
    attack.missedAt = state.elapsed;
    attack.plunge = false;
    playTone(260, 185, "triangle", 0.07, 112);
  }
}

function nianNose(boss) {
  const attack = boss.attack;
  const surge = attack?.type === "rift" ? Math.max(0, 1 - Math.abs(attack.remaining) / 480) : 0;
  return -24 + 242 * boss.approach + 21 * surge;
}

function lionPathY(distance) {
  const rise = Math.min(1, Math.max(0, distance / 122));
  return groundY - 75 - 35 * rise * (2 - rise);
}

// The warning, projectile and collision bounds follow the same arc.
function lionProjectile(remaining) {
  const origin = nianNose(state.boss) - 14;
  const distance = (player.x - origin) * (1 - remaining / lionFlightMs);
  const scale = Math.min(1, 0.22 + distance / 148);
  const w = 128 * scale, h = 96 * scale;
  return { x: origin + distance - w / 2, y: lionPathY(distance) - h / 2, w, h };
}

function nianHitboxes(attack) {
  const { type, remaining } = attack;
  if (type === "lion") {
    if (remaining > lionFlightMs) return [];
    const box = lionProjectile(remaining);
    return box.x > canvas.width + 50 ? [] : [box];
  }
  if (type === "drum") return [];
  const boxes = [];
  for (let i = -2; i <= 2; i++) {
    const age = (-remaining - i * 48) / 180;
    if (age <= 0 || age >= 1) continue;
    const h = (98 - Math.abs(i) * 14) * Math.sin(Math.PI * age);
    boxes.push({ x: player.x + i * 54 - 27, y: groundY - h, w: 54, h });
  }
  return boxes;
}

function firecrackerPosition(attack) {
  const { type, remaining } = attack;
  if (type === "drum") {
    return attack.stomps === drums.count
      ? { x: player.x, y: player.y - 66 }
      : { x: drumX(attack, drums.count - 1), y: drums.top - 84 };
  }
  return {
    x: player.x + (remaining + 50) * 0.43,
    y: (type === "rift" ? 129 : 318) + 4 * Math.sin(remaining / 130)
  };
}

function updateFirecracker(boss, attack) {
  if (attack.scored) return;
  if (!attack.toss) {
    if (attack.type === "drum" && attack.stomps !== drums.count) return;
    if (attack.type === "lion" && player.slideBlend <= 0.45) return;
    const { x, y } = firecrackerPosition(attack);
    if (!isColliding(playerHitbox(), { x: x - 16, y: y - 25, w: 32, h: 50 })) return;
    attack.toss = { x, y, start: state.elapsed };
    playTone(540, 180, "triangle", 0.1, 1450);
  }
  if (state.elapsed - attack.toss.start < throwDuration) return;
  attack.scored = true;
  boss.hp--;
  boss.hitAt = state.elapsed;
  playChaseEffect("crackers");
}

function nianInstruction(attack) {
  if (!attack) return "接鞭炮反击";
  if (attack.scored) return "命中  −1";
  if (attack.toss && attack.type === "lion" && attack.remaining > -160) return "↓ 保持下铲";
  if (attack.toss) return "鞭炮反击！";
  if (attack.type === "drum") {
    if (attack.missedAt != null) return "断连 · 无鞭炮";
    if (player.jumpsUsed > 0 && !attack.plunge) return "↓ 下铲落鼓";
    if (drumJumpDue(attack)) return "↑ 跳上第 " + (attack.stomps + 1) + " 面";
    return "连踩战鼓  " + attack.stomps + " / " + drums.count;
  }
  if (attack.remaining < -240) return "漏接，等下一招";
  if (attack.type === "rift") {
    if (attack.remaining > attack.spec.cue) return "踏岁地火 · 准备";
    return player.onGround ? "↑ 现在起跳" : "空中接鞭炮";
  }
  return attack.remaining > attack.spec.cue ? "焰狮扑击  ↓" : "↓ 铲接鞭炮";
}
