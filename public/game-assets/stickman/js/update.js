function update(deltaMs) {
  if (!state.running) {
    return;
  }
  if (state.tutorial && updateLessonFeedback(deltaMs)) return;
  state.elapsed += deltaMs;
  if (state.elapsed > state.comboUntil) state.combo = 0;
  if (!hasShield() && state.shieldHits > 0) {
    consumeShield();
  }

  const dt = Math.min(deltaMs / 16.6667, 2);
  const reviveInvincible = hasReviveInvincible();
  const ljwDashing = hasLjwDash();
  const invincible = reviveInvincible || ljwDashing;
  state.prevSpeed = state.speed;
  if (ljwDashing) {
    state.speed = Math.max(state.speed, ljwDashSpeed);
  } else if (!state.tutorial) {
    state.speed += 0.00008 * deltaMs * (1 - state.speed / 13.5);
  }
  state.scroll += state.speed * dt;
  advanceTerrain(state.speed * dt);

  let currentGravity = gravity;
  // A tap during ascent takes effect at the apex of the jump.
  if (state.downPressed) queuePlunge();
  if ((state.downPressed || state.boss?.attack?.plunge) && !player.onGround && player.vy > -1) {
    currentGravity += fastFallAccel;
  }

  const previousY = player.y;
  if (ljwDashing) {
    const hover = Math.sin(state.elapsed * 0.009) * 6;
    player.vy = 0;
    player.y = ljwDashFlyY + hover;
    player.onGround = false;
    player.jumpsUsed = 0;
    player.slideBlend = 0;
  } else {
    player.vy += currentGravity * dt;
    player.y += player.vy * dt;
  }

  if (!ljwDashing) resolveFloor(previousY, invincible);
  if (!state.running || state.tutorial?.feedback === "retry") return;
  const targetSlide = player.onGround && state.downPressed ? 1 : 0;
  // === 滑铲特效：灰尘拖尾、火花、地面划痕 ===
if (player.onGround && player.slideBlend > 0.45 && state.running) {
  spawnSlideDust();
  spawnSlideSparks();
  spawnSkidMark();
}

// === 灰尘粒子更新 ===
for (let i = state.particles.length - 1; i >= 0; i--) {
  const p = state.particles[i];
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.vy += 0.06 * dt;
  p.vx *= 0.98;
  p.size *= 0.985;
  p.life -= p.decay * dt;

  if (p.life <= 0 || p.size < 0.5) {
    state.particles.splice(i, 1);
  }
}

// === 火花更新 ===
for (let i = state.sparks.length - 1; i >= 0; i--) {
  const s = state.sparks[i];
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.vy += 0.12 * dt;
  s.vx *= 0.985;
  s.size *= 0.97;
  s.life -= s.decay * dt;

  if (s.life <= 0 || s.size < 0.4) {
    state.sparks.splice(i, 1);
  }
}

// === 划痕更新 ===
for (let i = state.skidMarks.length - 1; i >= 0; i--) {
  const m = state.skidMarks[i];
  m.x -= state.speed * dt; // 地面在动，划痕也要随场景左移
  m.life -= m.decay * dt;

  if (m.life <= 0 || m.x + m.w < -20) {
    state.skidMarks.splice(i, 1);
  }
}

  if (targetSlide && player.slideBlend === 0) state.lastSlideAt = state.elapsed;
  if (targetSlide > player.slideBlend) {
    player.slideBlend = Math.min(1, player.slideBlend + 0.18 * dt);
  } else if (targetSlide < player.slideBlend) {
    player.slideBlend = Math.max(0, player.slideBlend - 0.14 * dt);
  }
  if (!state.tutorial && state.characterId === "csy" && targetSlide > 0 && player.slideBlend > 0.45) {
    addCsySlideCharge(deltaMs);
  }

  state.dayTime += state.dayDirection * deltaMs * 0.000015;
  if (state.dayTime > 1) {
    state.dayTime = 1;
    state.dayDirection = -1;
  } else if (state.dayTime < 0) {
    state.dayTime = 0;
    state.dayDirection = 1;
  }

  player.runCycle += dt * (0.11 + state.speed * 0.014);
  player.landRecover = Math.max(0, player.landRecover - 0.09 * dt);
  if (state.tutorial) {
    if (state.boss && (!state.tutorial.feedback || state.boss.phase === "retreat")) {
      updateBossChase(deltaMs, previousY);
    }
    if (state.tutorial.feedback === "retry") return;
  } else if (!state.inSecretRealm && !ljwDashing) {
    updateBossChase(deltaMs, previousY);
    if (!state.running) return;
    updateSceneFade(deltaMs);
  }

  if (state.inSecretRealm) {
    updateSecretRealmCoins(dt);
  } else if (!state.tutorial && state.sceneTransitionPhase === "none") {
    state.obstacleTimer += deltaMs;
    if (state.obstacleTimer >= state.obstacleInterval) {
      state.obstacleTimer = 0;
      addObstacle();
      state.obstacleInterval = 860 + Math.random() * 520;
    }

    state.cliffTimer += deltaMs;
    if (state.cliffTimer >= state.cliffInterval) {
      state.cliffTimer = 0;
      addTerrain();
      // 随着速度提升更密集
      state.cliffInterval = 6200 - Math.min(2200, (state.speed - 6.6) * 180) + Math.random() * 2600;
    }

    state.powerupTimer += deltaMs;
    if (state.powerupTimer >= state.powerupInterval) {
      state.powerupTimer = 0;
      addShieldPowerup();
      state.powerupInterval = 15000 + Math.random() * 9000;
    }

    // 前 400m 不加入导弹，避免开局同时学习跳跃/下铲/导弹。
    if (state.distance > 400) {
      state.cannonTimer += deltaMs;
      if (state.cannonTimer >= state.cannonInterval && cannonballs.length < 1) {
        if (addCannonball()) {
          state.cannonTimer = 0;
          state.cannonInterval = getNextCannonInterval();
        } else {
          state.cannonTimer = state.cannonInterval - 300;
        }
      }
    } else {
      state.cannonTimer = 0;
    }
  }

  for (let i = coins.length - 1; i >= 0; i -= 1) {
    const c = coins[i];
    c.x -= state.speed * dt;
    if (c.x + c.r < -20) {
      coins.splice(i, 1);
      continue;
    }
    if (!c.trail && isCoinInvalid(c)) {
      coins.splice(i, 1);
      continue;
    }
    const captured = ljwDashing && applyCoinMagnet(c, dt);
    if (!ljwDashing) c.trail = null;
    const hb = playerHitbox();
    const cx = c.x;
    const cy = c.y;
    const closestX = Math.max(hb.x, Math.min(cx, hb.x + hb.w));
    const closestY = Math.max(hb.y, Math.min(cy, hb.y + hb.h));
    const dx = cx - closestX;
    const dy = cy - closestY;
    if (captured || dx * dx + dy * dy < c.r * c.r) {
      collectCoin(c);
      coins.splice(i, 1);
    }
  }

  for (let i = powerups.length - 1; i >= 0; i -= 1) {
    const p = powerups[i];
    p.x -= state.speed * dt;
    if (p.x + p.w < -30) {
      powerups.splice(i, 1);
      continue;
    }
    if (isColliding(playerHitbox(), p)) {
      activateShield();
      powerups.splice(i, 1);
    }
  }

  for (let i = obstacles.length - 1; i >= 0; i -= 1) {
    const o = obstacles[i];
    o.x -= state.speed * dt;
    if (o.x + o.w < -60) {
      obstacles.splice(i, 1);
      continue;
    }
    if (o.type === "sandstorm") {
      const now = state.elapsed;
      if (state.sandstormTriggeredThisDesert) {
        continue;
      }
      const warningLead = Math.max(480, state.speed * 120);
      if (!o.warned && o.x < canvas.width + warningLead) {
        o.warned = true;
        o.triggerAt = now + 2000;
        state.sandstormWarningUntil = Math.max(state.sandstormWarningUntil, o.triggerAt);
      }
      if (!o.triggered && o.warned && now >= o.triggerAt) {
        o.triggered = true;
        state.sandstormTriggeredThisDesert = true;
        state.sandstormUntil = Math.max(state.sandstormUntil, now + 8000);
      }
      continue;
    }
    if (o.challenge) updateChallenge(o, invincible);
    const boxes = o.challenge ? challengeBoxes(o) : [getObstacleCollisionBox(o)];
    const hitbox = playerHitbox();
    const hit = boxes.some(box => box.x + box.w >= player.x - 12 && isColliding(hitbox, box));
    // Missing the wind is a fall, including when a high arc clears the sand.
    if (o.type === "wind" && o.windAt == null && (o.missed || hit)) {
      o.missed = true;
      if (!tryUseReviveFan(o)) triggerGameOver();
      return;
    }
    if (ljwDashing && (o.challenge || isSlideRequiredObstacle(o)) && hit) {
      obstacles.splice(i, 1);
      playShieldBreakSound();
      continue;
    }
    if (invincible || o.protected) {
      o.perfect = false;
      continue;
    }
    if (hit) {
      if (hasShield()) {
        consumeShield();
        playShieldBreakSound();
        obstacles.splice(i, 1);
      } else {
        if (!tryUseReviveFan()) triggerGameOver();
        return;
      }
    } else if (o.challenge) {
      boxes.forEach((box, i) => trackDodge(o.dodges[i], box, box.high));
    } else {
      trackDodge(o, boxes[0], isSlideRequiredObstacle(o));
    }
  }

  for (let i = cannonballs.length - 1; i >= 0; i--) {
    const c = cannonballs[i];
    if (c.warning) {
      if (state.elapsed - c.spawnTime > 1000) {
        c.warning = false;
        playChaseEffect("launch");
      }
      continue;
    }
    c.x -= c.speed * dt;
    if (c.x + c.w / 2 < -20) {
      cannonballs.splice(i, 1);
      continue;
    }
    const box = cannonHitbox(c);
    if (invincible) {
      c.perfect = false;
      continue;
    }
    if (isColliding(playerHitbox(), box)) {
      if (hasShield()) {
        consumeShield();
        playShieldBreakSound();
        cannonballs.splice(i, 1);
      } else {
        if (!tryUseReviveFan()) triggerGameOver();
        return;
      }
    } else {
      trackDodge(c, box, c.y < groundY - 60);
    }
  }
  if (!state.running) return;
  if (state.tutorial) {
    checkLessonPassed();
    return;
  }
  const runDistance = (0.05 + state.speed * 0.015) * dt;
  state.distance += runDistance;
  if (ljwDashing) {
    state.ljwDashDistance += runDistance;
  }
  if (state.inSecretRealm) {
    state.secretDistance += runDistance;
  }
  state.score += runDistance * getScoreMultiplier();
  if (state.inSecretRealm && state.secretDistance >= secretRealmDistance) {
    exitSecretRealm();
  }
  if (ljwDashing && state.ljwDashDistance >= ljwDashDistance) {
    finishLjwDash();
  }

}

function cannonHitbox(c) {
  return { x: c.x - c.hitW / 2, y: c.y - c.hitH / 2, w: c.hitW, h: c.hitH };
}

function playerHitbox() {
  if (player.slideBlend > 0.45) {
    return {
      x: player.x - 39,
      y: player.y - 48,
      w: 83,
      h: 46
    };
  }
  const bodyTop = player.y - player.bodyHeight;
  const headHalf = player.headSize * 0.5;
  return {
    x: player.x - Math.max(18, headHalf),
    y: bodyTop - player.headSize,
    w: Math.max(36, player.headSize),
    h: player.bodyHeight + player.headSize
  };
}

function getObstacleCollisionBox(obstacle) {
  if (obstacle.type === "lowbar") {
    return obstacle;
  }
  if (obstacle.type === "spike") {
    return {
      x: obstacle.x + 4,
      y: obstacle.y + 10,
      w: Math.max(8, obstacle.w - 8),
      h: Math.max(8, obstacle.h - 10)
    };
  }
  if (obstacle.type === "trafficGate") {
    return {
      x: obstacle.x + 7,
      y: obstacle.y + 8,
      w: Math.max(10, obstacle.w - 14),
      h: Math.max(10, obstacle.h - 8)
    };
  }
  if (obstacle.type === "lanternSwing" || obstacle.type === "spikedMace") {
    const { x, y } = swingPose(obstacle);
    const w = obstacle.type === "lanternSwing" ? 38 : 48;
    return { x: x - w / 2, y: y - 25, w, h: 50 };
  }
  if (obstacle.type === "palaceGate") {
    return {
      x: obstacle.x + 12,
      y: obstacle.y,
      w: Math.max(12, obstacle.w - 24),
      h: obstacle.h
    };
  }
  return obstacle;
}

function collectCoin(coin) {
  state.collected++;
  state.combo++;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  state.comboUntil = state.elapsed + comboWindowMs;
  state.score += coinBonus * getScoreMultiplier();
  const bonus = state.combo % 10 === 0
    ? Math.round(Math.min(state.combo, 50) * getScoreMultiplier()) : 0;
  state.score += bonus;
  state.comboBonus += bonus;
  flashRunner(bonus ? `连收 ×${state.combo}  +${bonus}` : "", "#ffdb67", coin.x, coin.y);
  if (!coin.secret) addSecretCharge(1);
  playCoinSound();
}

// Check the last action at the leading edge, pay only after clearing the trailing edge.
function trackDodge(hazard, box, slide) {
  if (state.tutorial) return;
  if (hazard.checked === undefined && box.x <= player.x + player.headSize / 2) {
    const since = state.elapsed - (slide ? state.lastSlideAt : state.lastJumpAt);
    const evading = slide ? player.slideBlend > 0.45 :
      !player.onGround && player.y <= box.y && player.jumpFromY > box.y;
    hazard.checked = true;
    hazard.perfect = evading && since <= perfectDodgeWindowMs;
  }
  if (!hazard.perfect || box.x + box.w >= player.x - 32) return;
  hazard.perfect = false;
  const bonus = Math.round(perfectDodgeBonus * getScoreMultiplier());
  state.perfectCount++;
  state.perfectBonus += bonus;
  state.score += bonus;
  flashRunner(`惊险！+${bonus}`, "#82ffef");
  playTone(720, 160, "triangle", 0.08, 1440);
}

function updateSceneFade(deltaMs) {
  if (state.boss?.phase === "escaped") {
    state.boss = null;
    state.sceneTransitionPhase = "fade";
    state.sceneTransitionTimer = 0;
  }
  if (state.sceneTransitionPhase !== "fade") return;
  state.sceneTransitionTimer += deltaMs;
  if (state.sceneTransitionTimer < sceneFadeMs) return;
  state.sceneIndex = state.nextSceneIndex;
  state.nextSceneIndex = pickNextSceneIndex(state.sceneIndex);
  state.nextSceneDistance = state.distance + sceneLength;
  state.nextChallengeDistance = state.distance + 65;
  state.challengeCount = 0;
  state.sandstormTriggeredThisDesert = false;
  state.obstacleTimer = state.cliffTimer = state.cannonTimer = 0;
  state.sceneTransitionTimer = 0;
  state.sceneTransitionPhase = "none";
}

function pickNextSceneIndex(currentIndex) {
  const currentOrderIndex = sceneOrder.indexOf(currentIndex);
  if (currentOrderIndex === -1) {
    return sceneOrder[0];
  }
  return sceneOrder[(currentOrderIndex + 1) % sceneOrder.length];
}

function magnetMouth() {
  return { x: player.x + 107, y: player.y - 8 + Math.sin(state.elapsed / 140) * 6 };
}

function applyCoinMagnet(coin, dt) {
  const target = magnetMouth();
  const dx = target.x - coin.x;
  const dy = target.y - coin.y;
  const distance = Math.hypot(dx, dy);
  if (!coin.trail && distance > ljwDashMagnetRadius) return false;
  if (distance < 21) return true;
  coin.trail ??= [];
  coin.trail.push({ x: coin.x, y: coin.y });
  if (coin.trail.length > 10) coin.trail.shift();
  const progress = Math.max(0, 1 - distance / ljwDashMagnetRadius);
  const pull = Math.min(1, dt * (0.09 + ljwDashMagnetSpeed * progress ** 2));
  const curl = dt * (1 - progress) * 0.11 * (dy > 0 ? -1 : 1);
  coin.x += dx * pull - dy * curl;
  coin.y += dy * pull + dx * curl;
  return Math.hypot(target.x - coin.x, target.y - coin.y) < 21;
}

function isCoinInvalid(coin) {
  const size = coin.r * 2;
  if (coin.overGap) return isRectOverObstacles(coin.x - coin.r, coin.y - coin.r, size, size);
  return !canSpawnCollectibleRect(
    coin.x - coin.r,
    coin.y - coin.r,
    size,
    size,
    coin.padding ?? 18
  );
}

function isColliding(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function rectsOverlap(aX, aY, aW, aH, bX, bY, bW, bH) {
  return aX < bX + bW && aX + aW > bX && aY < bY + bH && aY + aH > bY;
}

function isSolidGroundAt(x) {
  // cliffs 表示“地面缺口”，只要落在缺口内部就认为无地面可站立
  for (const c of cliffs) {
    if (x > c.x && x < c.x + c.w) {
      return false;
    }
  }
  return true;
}

function isRectOverObstacles(x, y, w, h) {
  for (const o of obstacles) {
    if (rectsOverlap(x, y, w, h, o.x, o.y, o.w, o.h)) {
      return true;
    }
  }
  return false;
}

function hasLowbarNearX(x, padding = 1000) {
  for (const o of obstacles) {
    if (o.type !== "lowbar") continue;
    if (x + padding > o.x && x - padding < o.x + o.w) {
      return true;
    }
  }
  return false;
}

function hasLowbarNearRange(startX, endX, padding = 1000) {
  for (const o of obstacles) {
    if (o.type !== "lowbar") continue;
    if (endX + padding > o.x && startX - padding < o.x + o.w) {
      return true;
    }
  }
  return false;
}

function hasJumpObstacleNearRange(startX, endX, padding = 1000) {
  for (const o of obstacles) {
    if (o.type === "lowbar") continue;
    if (endX + padding > o.x && startX - padding < o.x + o.w) {
      return true;
    }
  }
  return false;
}

function hasCliffNearX(x, padding = 1000) {
  for (const c of cliffs) {
    if (x + padding > c.x && x - padding < c.x + c.w) {
      return true;
    }
  }
  return false;
}

function hasCliffNearRange(startX, endX, padding = 1000) {
  if (roads.some(r => endX + padding > r.x && startX - padding < r.x + r.w)) return true;
  for (const c of cliffs) {
    if (endX + padding > c.x && startX - padding < c.x + c.w) {
      return true;
    }
  }
  return false;
}

function canSpawnRect(x, y, w, h) {
  // 生成物允许在障碍“上方/周围”，但不允许与障碍相交；
  // 并且需要落在有地面的区域（避免生成在悬崖空洞中）。
  const leftX = x + w * 0.25;
  const rightX = x + w * 0.75;
  if (!isSolidGroundAt(leftX) || !isSolidGroundAt(rightX)) {
    return false;
  }
  if (isRectOverObstacles(x, y, w, h)) {
    return false;
  }
  return true;
}

function isRectNearCliff(x, y, w, h, padding = 0) {
  for (const c of cliffs) {
    if (x + w + padding > c.x && x - padding < c.x + c.w) {
      return true;
    }
  }
  return false;
}

function canSpawnCollectibleRect(x, y, w, h, padding = 0) {
  if (!canSpawnRect(x, y, w, h)) {
    return false;
  }
  if (isRectTooCloseToObstacles(x, y, w, h, padding)) {
    return false;
  }
  if (isRectNearCliff(x, y, w, h, collectibleCliffPadding + padding)) {
    return false;
  }
  return true;
}

function getNextCannonInterval() {
  if (state.score <= 1000) {
    return 12000 + Math.random() * 6000;
  }
  const base = 9000;
  const difficulty = Math.min(2500, (state.score - 1000) * 0.25);
  return base - difficulty + Math.random() * 5000;
}

function updateSecretRealmCoins(dt) {
  state.secretCoinTimer += state.speed * dt;
  while (state.secretCoinTimer >= secretCoinSpacing) {
    state.secretCoinTimer -= secretCoinSpacing;
    addSecretCoinColumn(canvas.width + 40 - state.secretCoinTimer + state.speed * dt);
  }
}

function addSecretCoinColumn(x) {
  const r = 10;
  const rows = [groundY - 64, groundY - 112, groundY - 160];
  for (const y of rows) {
    coins.push({
      x,
      y,
      r,
      secret: true
    });
  }
}
