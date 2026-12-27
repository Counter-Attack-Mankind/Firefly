// Reserve a full encounter on level ground. Distances between its moving parts
// scale with speed so the same inputs work at the start and late in a run.
const courseChallenges = {
  city: { type: "grid", name: "交错电网", scene: "city", challenge: true },
  maze: { type: "gong", name: "鸣锣开闸", scene: "maze", challenge: true },
  desert: { type: "wind", name: "流沙风廊", scene: "desert", challenge: true }
};
const gridWidth = 46;
const gongHeight = 203;
// The visibly blue area spans 20 physics frames at every running speed.
const windCenter = 10;

function spawnChallenge(scene, x, highFirst = false) {
  const speed = state.speed;
  const w = scene === "city" ? speed * 54 + gridWidth : scene === "maze" ? speed * 36 + 68 : speed * 42;
  const obstacle = {
    ...courseChallenges[scene], x, w, y: 0, h: groundY, spacing: speed,
    highFirst, liveGate: null, openedAt: null, windAt: null, missed: false, passed: false, protected: false,
    dodges: [{}, {}]
  };
  obstacles.push(obstacle);
  return obstacle;
}

function tryAddChallenge() {
  if (state.distance < state.nextChallengeDistance || state.nextSceneDistance - state.distance < 55 ||
      hasLjwDash() || cannonballs.length || obstacles.some(o => o.challenge || o.type === "sandstorm") ||
      state.elapsed < Math.max(state.sandstormUntil, state.sandstormWarningUntil)) return false;
  const x = Math.max(canvas.width + 230, courseEndX() + state.speed * 52);
  // Don't add to an already long queue behind a fork.
  if (x > canvas.width + state.speed * 135) return false;
  spawnChallenge(getCurrentSceneTheme().id, x, state.challengeCount++ % 2 === 1);
  state.nextChallengeDistance = state.distance + 112 + Math.random() * 40;
  return true;
}

function challengeBoxes(o) {
  if (o.type === "grid") {
    return [o.x, o.x + o.w - gridWidth].map((x, i) => {
      const high = i === 0 ? o.highFirst : !o.highFirst;
      return { x, y: high ? 0 : groundY - 68, w: gridWidth, h: high ? groundY - 78 : 68, high };
    });
  }
  if (o.type === "gong") {
    return o.openedAt == null ? [{ x: o.x + o.w - 58, y: 0, w: 58, h: groundY }] : [];
  }
  return [{ x: o.x, y: groundY - 21, w: o.w, h: 21 }];
}

function nextGridGate(o) {
  return challengeBoxes(o).find(box => box.x + box.w >= player.x - 32);
}

function inWindColumn(o) {
  const offset = player.x - o.x;
  return offset >= 0 && offset <= o.spacing * windCenter * 2;
}

// Sample the column at the actual press, before the course scrolls again.
function takeWindJump() {
  const wind = obstacles.find(o => o.type === "wind" && !o.passed && o.windAt == null && inWindColumn(o));
  if (!wind) return;
  wind.windAt = state.elapsed;
  // A low entry at the leading edge needs extra lift to clear the far lip.
  const lowEntry = Math.max(0, 1 - (playerGroundY - player.y) / 155);
  player.vy = jumpPower - 4.5 * lowEntry;
  playChaseEffect("wind");
}

function challengeCue(o) {
  if (o.passed || o.protected || o.openedAt != null) return "";
  let frames = (o.x - player.x) / state.speed;
  if (o.type === "grid") {
    const gate = nextGridGate(o);
    if (!gate) return "";
    frames = (gate.x - player.x) / state.speed;
    if (gate.high) return frames <= 29 && !state.downPressed ? "slide" : "";
  }
  if (o.type === "wind") {
    if (o.windAt == null && player.jumpsUsed > 0 && player.jumpsUsed < getCurrentMaxJumps() &&
        inWindColumn(o)) return "second";
    return player.onGround && frames <= 23 && frames > 0 ? "first" : "";
  }
  return player.onGround && frames <= 25 && frames > 0 ? "now" : "";
}

function challengeHint(o) {
  const cue = challengeCue(o);
  if (o.type === "grid") {
    const gate = nextGridGate(o);
    if (!gate) return "电网已通过";
    if (gate.high) return state.downPressed ? "↓ 保持下铲" : cue ? "↓ 现在下铲" : "↓ 准备下铲";
    return cue ? "↑ 现在起跳" : state.downPressed ? "松开下铲，准备跳" :
      player.onGround ? "↑ 准备跳过电网" : "越过电网";
  }
  if (o.type === "gong") {
    if (o.openedAt != null) return "铜锣已响，闸门开启";
    if (o.x + 66 < player.x) return "错过铜锣";
    return cue ? "↑ 起跳撞锣" : player.onGround ? "↑ 跳起撞响铜锣" : "瞄准金锣";
  }
  if (o.missed) return "错过蓝色风眼";
  if (cue === "second") return "↑ 蓝区再跳！";
  if (cue === "first") return "↑ 现在起跳";
  if (o.windAt != null) return "乘风飞跃";
  if (player.jumpsUsed >= getCurrentMaxJumps()) return "起跳过早，错过风眼";
  return player.onGround ? "↑ 跳起，蓝区再跳" : "等蓝区亮起再跳";
}

function updateChallenge(o, invincible) {
  if (o.passed) return;
  if (o.type === "wind" && o.windAt == null && o.x + o.spacing * windCenter * 2 < player.x) {
    o.missed = true;
    return;
  }
  if (invincible && o.type !== "wind" && o.x <= player.x + 60 && o.x + o.w >= player.x - 32) o.protected = true;
  if (o.protected) return;
  if (o.type === "grid") {
    const gate = nextGridGate(o);
    if (gate && (gate.x - player.x) / state.speed <= 42 && gate.high !== o.liveGate) {
      o.liveGate = gate.high;
      playChaseEffect("grid", undefined, gate.high ? 0.9 : 1.13);
    }
  }
  if (o.type === "gong" && o.openedAt == null && !player.onGround &&
      isColliding(playerHitbox(), { x: o.x, y: groundY - gongHeight - 32, w: 64, h: 64 })) {
    o.openedAt = state.elapsed;
    playChaseEffect("gong");
  }
  if (o.x + o.w >= player.x - 32) return;
  o.passed = true;
  if (state.tutorial) return;
  const bonus = Math.round(80 * getScoreMultiplier());
  state.score += bonus;
  flashRunner(o.name + "  +" + bonus, "#ffec8a");
  playTone(850, 230, "triangle", 0.06, 1630);
}
