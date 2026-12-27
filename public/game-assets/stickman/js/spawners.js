function getSafeDistance() {
  // 玩家反应时间（秒）
  const reactionTime = 0.9;
  const dynamicDist = state.speed * reactionTime * 60;

  return Math.max(lowbarCliffMinDistance, dynamicDist);
}

function addObstacle() {
  if (tryAddChallenge()) return;
  const r = state.distance < 18 ? 1 : Math.random();
  const spawnX = getObstacleSpawnX();
  if (r < 0.18 && addSceneSpecialObstacle(spawnX)) {
    return;
  }
  if (r < 0.38) {
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const theme = getCurrentSceneTheme();
      const x = getObstacleSpawnX();
      const w = lowbarVisualWidth + Math.random() * 28;
      const h = lowbarVisualHeight;
      const y = 0;
      if (hasCliffNearRange(x, x + w, getSafeDistance())) continue;
      if (hasJumpObstacleNearRange(x, x + w, lowbarJumpMinDistance)) continue;
      addPlannedObstacle({ type: "lowbar", sceneId: theme.id, x, y, w, h });
      return;
    }
  }
  addJumpObstacleForScene(spawnX);
}

function addSceneSpecialObstacle(spawnX) {
  const theme = getCurrentSceneTheme();
  let obstacle = null;

  if (theme.id === "city") {
    if (Math.random() < 0.5) {
      const w = 62;
      const h = 72;
      obstacle = {
        type: "trafficGate",
        x: spawnX,
        y: groundY + 1 - h,
        w,
        h
      };
    } else {
      const w = 116;
      const h = 156;
      obstacle = {
        type: "spikedMace",
        x: spawnX,
        y: 0,
        w,
        h,
        swingRange: 56,
        phase: Math.random() * Math.PI * 2
      };
    }
  } else if (theme.id === "desert") {
    if (obstacles.some(o => o.challenge)) return false;
    const w = 118 + Math.random() * 34;
    obstacle = {
      type: "sandstorm",
      x: spawnX,
      y: groundY - 150,
      w,
      h: 92,
      phase: Math.random() * Math.PI * 2
    };
  } else if (theme.id === "maze") {
    if (Math.random() < 0.5) {
      const w = 132 + Math.random() * 26;
      obstacle = {
        type: "palaceGate",
        x: spawnX,
        y: 0,
        w,
        h: groundY - lowbarGroundClearance
      };
    } else {
      const w = 96;
      const h = 116;
      obstacle = {
        type: "lanternSwing",
        x: spawnX,
        y: 0,
        w,
        h,
        swingRange: 58,
        phase: Math.random() * Math.PI * 2
      };
    }
  }

  if (!obstacle) {
    return false;
  }

  const padding = obstacle.type === "spikedMace" ? 180 : lowbarJumpMinDistance;
  if (hasCliffNearRange(obstacle.x, obstacle.x + obstacle.w, getSafeDistance())) return false;
  if (hasLowbarNearRange(obstacle.x, obstacle.x + obstacle.w, padding)) return false;
  if (hasJumpObstacleNearRange(obstacle.x, obstacle.x + obstacle.w, jumpObstacleMinDistance)) return false;

  addPlannedObstacle(obstacle);
  return true;
}

function getObstacleSpawnX() {
  return canvas.width + obstacleSpawnLeadMin + Math.random() * obstacleSpawnLeadRange;
}

function addPlannedObstacle(obstacle) {
  // 留出落地或收铲时间，避免高速时连续障碍无法通过。
  const recovery = state.speed * 38;
  if (cannonballs.some(c => cannonConflict(obstacle, c))) return;
  if (hasCliffNearRange(obstacle.x, obstacle.x + obstacle.w, recovery)) return;
  if (obstacles.some(o => o.type !== "sandstorm" && obstacle.x - o.x - o.w < recovery)) return;
  obstacles.push(obstacle);
  planCoinsForObstacle(obstacle);
}

function addJumpObstacleForScene(spawnX) {
  const theme = getCurrentSceneTheme();
  let w;
  let h;

  if (theme.obstacleType === "pillar") {
    h = 70 + Math.random() * 40;
    w = 42 + Math.random() * 14;
  } else if (theme.obstacleType === "block") {
    h = 42 + Math.random() * 22;
    w = 44 + Math.random() * 18;
  } else {
    h = 34 + Math.random() * 30;
    w = 42 + Math.random() * 26;
  }

  if (hasLowbarNearRange(spawnX, spawnX + w, lowbarJumpMinDistance)) {
    return;
  }
  if (hasJumpObstacleNearRange(spawnX, spawnX + w, jumpObstacleMinDistance)) {
    return;
  }
  if (hasCliffNearRange(spawnX, spawnX + w, collectibleCliffPadding + 100)) {
    return;
  }

  addPlannedObstacle({
    type: theme.obstacleType,
    x: spawnX,
    y: groundY + 1 - h,
    w,
    h
  });
}
// Compare arrival times, not screen coordinates. A missile waits one second
// before it flies, then moves faster than every other obstacle on the course.
function cannonConflict(o, c) {
  if (o.type === "sandstorm") return false;
  const warning = Math.max(0, c.spawnTime + 1000 - state.elapsed) * 0.06;
  const impact = warning + (c.x - player.x) / c.speed;
  const first = (o.x - player.x) / state.speed;
  const last = (o.x + o.w - player.x) / state.speed;
  // A full jump takes 39 frames. Reserve the edges of both hitboxes too.
  return first < impact + 46 && last > impact - 46;
}

function addCannonball() {
  // Keep a clear runway on either side of gaps, forks and multi-step actions.
  if (obstacles.some(o => o.challenge && !o.passed)) return false;
  if (roads.some(r => r.x + r.w > player.x) || cliffs.some(c => c.x + c.w > player.x)) return false;
  const shot = {
    x: canvas.width + 200,
    y: groundY - (state.nextCannonHigh ? 120 : 18),
    r: 14, w: rpgDrawWidth, h: rpgDrawHeight,
    hitW: rpgHitWidth, hitH: rpgHitHeight,
    speed: state.speed + 10, spawnTime: state.elapsed, warning: true
  };
  if (obstacles.some(o => cannonConflict(o, shot))) return false;
  cannonballs.push(shot);
  playCannonWarningSound();
  state.nextCannonHigh = !state.nextCannonHigh;
  return true;
}

function isSlideRequiredObstacle(obstacle) {
  return (
    obstacle.type === "lowbar" ||
    obstacle.type === "palaceGate" ||
    obstacle.type === "spikedMace" ||
    obstacle.type === "lanternSwing"
  );
}

function addShieldPowerup() {
  const w = 28;
  const h = 28;
  // 生成点尽量靠右，并尝试避开当前障碍物与悬崖空洞
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const x = canvas.width + 170 + Math.random() * 240; // 顶点偏右，减少与障碍“同时生成重叠”
    const y = groundY - 76 - Math.random() * 104; // 悬浮高度
    if (!canSpawnCollectibleRect(x, y, w, h, 36)) continue;
    if (hasCliffNearRange(x, x + w, 100)) continue;
    powerups.push({ type: "shield", x, y, w, h });
    return;
  }
}

function isRectTooCloseToPowerups(x, y, w, h, padding = 0) {
  for (const p of powerups) {
    if (rectsOverlap(x - padding, y - padding, w + padding * 2, h + padding * 2, p.x, p.y, p.w, p.h)) {
      return true;
    }
  }
  return false;
}

function isRectTooCloseToObstacles(x, y, w, h, extraPadding = 0) {
  for (const o of obstacles) {
    let padding = 20;

    if (o.type === "lowbar") padding = 36;   // 滑铲空间要更大
    if (o.type === "pillar") padding = 28;
    if (o.type === "spike") padding = 18;
    padding = Math.max(0, padding + extraPadding);

    if (
      rectsOverlap(
        x - padding,
        y - padding,
        w + padding * 2,
        h + padding * 2,
        o.x,
        o.y,
        o.w,
        o.h
      )
    ) {
      return true;
    }
  }
  return false;
}

// Reject individual conflicts, keeping the rest of a readable route.
function placeRouteCoin(x, y, overGap = false, padding = 0) {
  const r = 10;
  if (x - r <= canvas.width + coinPreloadBuffer) return;
  if (coins.some(c => (c.x - x) ** 2 + (c.y - y) ** 2 < (c.r + r + 12) ** 2)) return;
  if (isRectTooCloseToPowerups(x - r, y - r, 20, 20, 6)) return;
  const coin = { x, y, r, overGap, padding };
  if (!isCoinInvalid(coin)) coins.push(coin);
}

function planJumpCoins(target) {
  const center = target.x + target.w / 2;
  // Discrete integration matches update(): add gravity before moving the feet.
  const apex = -jumpPower / gravity - 0.5;
  const halfSpan = Math.min(17, 242 / state.speed);
  const count = state.speed > 8 ? 7 : 5;
  for (let i = 0; i < count; i++) {
    const offset = (2 * i / (count - 1) - 1) * halfSpan;
    const t = apex + offset;
    const feet = playerGroundY + jumpPower * t + gravity * t * (t + 1) / 2;
    const x = center + state.speed * offset;
    placeRouteCoin(x, feet - 36);
  }
}

function planCoinsForObstacle(o) {
  if (o.type === "sandstorm") return;
  if (isSlideRequiredObstacle(o)) {
    const center = o.x + o.w / 2;
    for (let i = -2; i <= 2; i++) placeRouteCoin(center + i * 43, groundY - 25, false, -30);
  } else {
    planJumpCoins(o);
  }
  // A short trail connects long safe stretches without covering the launch zone.
  const previous = obstacles.at(-2);
  if (!previous || previous.type === "sandstorm") return;
  const left = previous.x + previous.w + state.speed * 20;
  const right = o.x - state.speed * 20;
  if (right - left < 100 || hasCliffNearRange(left, right, 80)) return;
  for (let i = -1; i <= 1; i++) {
    placeRouteCoin((left + right) / 2 + i * 45, groundY - 46 + i * i * 9);
  }
}
