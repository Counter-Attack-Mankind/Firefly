function resetGame({ test = null } = {}) {
  state.developerRun = test;
  state.tutorial = null;
  setBossAudio(null);
  state.frameBudget = 0;
  for (const voice of voices) voice.pause();
  voices.clear();
  state.elapsed = state.scroll = state.collected = state.bestCombo = 0;
  state.combo = state.comboUntil = state.comboBonus = 0;
  state.perfectCount = state.perfectBonus = 0;
  state.lastJumpAt = state.lastSlideAt = -Infinity;
  state.flashes.length = 0;
  state.downPressed = false;
  dreamAudio.pause();
  alarmAudio.pause();
  state.started = true;
  state.running = true;
  state.paused = false;
  state.lastTime = 0;
  state.speed = test?.speed ?? 6.6;
  state.prevSpeed = state.speed;
  state.score = 0;
  state.distance = 0;
  state.secretCharge = 0;
  state.secretReady = false;
  state.inSecretRealm = false;
  state.secretDistance = 0;
  state.secretSavedSceneIndex = sceneOrder[0];
  state.secretCoinTimer = 0;
  state.doubleScoreUntil = 0;
  state.wdFanActive = false;
  state.wdSkillUsed = false;
  state.wdReviveUsed = false;
  state.wdSkillUseCount = 0;
  state.wdReviveInvincibleUntil = 0;
  state.ljwDashActive = false;
  state.ljwDashDistance = 0;
  state.ljwDashStartY = playerGroundY;
  state.ljwDashSavedSpeed = 6.6;
  state.ljwLandingInvincibleUntil = 0;
  state.scoreSubmitted = false;
  state.lockReleasedForRun = false;
  state.settlementVisible = false;
  state.deathReviewActive = false;
  state.deathReviewReadyAt = 0;
  state.sandstormUntil = 0;
  state.sandstormWarningUntil = 0;
  state.sandstormTriggeredThisDesert = false;
  if (typeof leaderboardResetRun === "function") {
    leaderboardResetRun();
  }
  state.obstacleTimer = 0;
  state.nextChallengeDistance = 65;
  state.challengeCount = 0;
  state.obstacleInterval = 1060;
  state.powerupTimer = 0;
  state.powerupInterval = 15000;
  state.sceneIndex = sceneOrder[0];
  state.nextSceneDistance = sceneLength;
  state.boss = null;
  state.bossEscapes = 0;
  state.nextSceneIndex = pickNextSceneIndex(state.sceneIndex);
  state.sceneTransitionPhase = "none";
  state.sceneTransitionTimer = 0;
  state.cliffCount = 0;
  state.cliffTimer = 0;
  state.cliffInterval = 7800;
  state.shieldHits = 0;
  state.shieldUntil = 0;

  state.cannonTimer = 0;
  state.cannonInterval = 14000;
  state.cannonCountUnder1000 = 0;
  state.nextCannonHigh = false;

  obstacles.length = 0;
  cliffs.length = 0;
  powerups.length = 0;
  coins.length = 0;
  cannonballs.length = 0;
  roads.length = 0;
  state.particles.length = 0;
  state.sparks.length = 0;
  state.skidMarks.length = 0;

  player.y = playerGroundY;
  player.x = playerRunX;
  player.vy = 0;
  player.onGround = true;
  player.jumpsUsed = 0;
  player.runCycle = 0;
  player.landRecover = 0;
  player.slideBlend = 0;

  losePlayed = false;
  playBgm(true);
  updateScore();
}

function triggerGameOver() {
  if (!state.running) {
    return;
  }
  if (state.tutorial) {
    retryLesson();
    return;
  }
  setBossAudio(null);
  state.running = false;
  if (!state.developerRun && Math.floor(state.score) > state.highScore) {
    state.highScore = Math.floor(state.score);
    saveHighScore(state.highScore);
  }
  alarmAudio.pause();
  dreamAudio.pause();
  state.deathReviewActive = true;
  state.deathReviewReadyAt = performance.now() + 650;
  state.downPressed = false;
  playGameOverSound();
  playLoseAudio();
  stopBgm();
}

function dismissDeathReview() {
  if (!state.deathReviewActive) {
    return false;
  }
  if (performance.now() < state.deathReviewReadyAt) {
    return false;
  }
  if (state.developerRun) {
    openDeveloperMenu();
    return true;
  }
  state.deathReviewActive = false;
  state.deathReviewReadyAt = 0;
  return true;
}

function addSecretCharge(amount) {
  if (state.inSecretRealm) {
    return;
  }
  const skill = getCurrentCharacterConfig();
  if (skill.skillType === "passive" || skill.skillType === "slideCharge") {
    return;
  }
  if (skill.skillType === "revive" && state.wdSkillUseCount >= wdSkillMaxUses) {
    state.secretCharge = 0;
    state.secretReady = false;
    if (typeof updateSecretProgressBar === "function") {
      updateSecretProgressBar();
    }
    return;
  }
  const wasReady = state.secretReady;
  state.secretCharge = Math.min(skill.chargeMax, state.secretCharge + amount);
  state.secretReady = state.secretCharge >= skill.chargeMax;
  if (!wasReady && state.secretReady) {
    playShieldPickupSound();
    flashRunner("技能就绪 · E");
  }
  if (typeof updateSecretProgressBar === "function") {
    updateSecretProgressBar();
  }
}

function useChargedSkill() {
  if (state.tutorial) return;
  if (!state.running || state.paused) return;
  const skill = getCurrentCharacterConfig();
  if ((skill.skillType === "dash" || skill.skillType === "dream") &&
      obstacles.some(o => o.type === "wind" && !o.passed)) {
    flashRunner("借风飞跃后可用 · 能量保留", "#81efff");
    return;
  }
  if (state.sceneTransitionPhase !== "none" && (skill.skillType === "dream" || skill.skillType === "dash")) {
    flashRunner("换景后可用 · 能量保留", "#ffe197");
    return;
  }
  if (skill.skillType === "passive" || skill.skillType === "slideCharge") {
    return;
  }
  if (skill.skillType === "shield") {
    activateChargedShield();
    return;
  }
  if (skill.skillType === "doubleScore") {
    activateDoubleScore();
    return;
  }
  if (skill.skillType === "revive") {
    activateReviveFan();
    return;
  }
  if (skill.skillType === "dash") {
    activateLjwDash();
    return;
  }
  enterSecretRealm();
}

function hasDoubleScore() {
  return state.elapsed < state.doubleScoreUntil;
}

function getScoreMultiplier() {
  return (hasDoubleScore() ? 2 : 1) * getWdSkillScoreMultiplier();
}

function getWdSkillScoreMultiplier() {
  if (state.characterId !== "wd") {
    return 1;
  }
  const index = Math.min(state.wdSkillUseCount, wdSkillScoreMultipliers.length - 1);
  return wdSkillScoreMultipliers[index] ?? 0;
}

function activateDoubleScore() {
  if (
    !state.started ||
    !state.running ||
    state.paused ||
    !state.secretReady ||
    state.inSecretRealm
  ) {
    return;
  }

  state.secretReady = false;
  state.secretCharge = 0;
  playSkillAudio();
  state.doubleScoreUntil = state.elapsed + doubleScoreDurationMs;
  if (typeof updateSecretProgressBar === "function") {
    updateSecretProgressBar();
  }
}

function activateChargedShield() {
  if (
    !state.started ||
    !state.running ||
    state.paused ||
    !state.secretReady ||
    state.inSecretRealm
  ) {
    return;
  }

  state.secretReady = false;
  state.secretCharge = 0;
  activateShield(shieldDurationMs * 2, "pdh", "skill");
  if (typeof updateSecretProgressBar === "function") {
    updateSecretProgressBar();
  }
}

function activateReviveFan() {
  if (
    !state.started ||
    !state.running ||
    state.paused ||
    !state.secretReady ||
    state.inSecretRealm ||
    state.wdFanActive ||
    state.wdSkillUseCount >= wdSkillMaxUses
  ) {
    if (state.wdSkillUseCount >= wdSkillMaxUses) {
      state.secretReady = false;
      state.secretCharge = 0;
      if (typeof updateSecretProgressBar === "function") {
        updateSecretProgressBar();
      }
    }
    return;
  }

  state.secretReady = false;
  state.secretCharge = 0;
  state.wdSkillUsed = true;
  state.wdSkillUseCount += 1;
  state.wdFanActive = true;
  state.wdReviveUsed = false;
  playSkillAudio();
  if (typeof updateSecretProgressBar === "function") {
    updateSecretProgressBar();
  }
}

function tryUseReviveFan(retryWind = null) {
  if (
    state.characterId !== "wd" ||
    !state.wdFanActive ||
    state.wdReviveUsed
  ) {
    return false;
  }

  state.wdFanActive = false;
  state.wdReviveUsed = true;
  state.wdReviveInvincibleUntil = state.elapsed + wdReviveInvincibleMs;
  state.downPressed = false;
  if (!state.boss) player.x = playerRunX;
  player.y = safeLandingY();
  player.vy = 0;
  player.onGround = true;
  player.jumpsUsed = 0;
  player.slideBlend = 0;
  if (retryWind) {
    // Retry the wind jump without compressing the course behind it.
    const start = retryWind.x;
    const rewind = player.x + state.speed * 66 - start;
    for (const items of [obstacles, roads, cliffs, coins, powerups]) {
      for (const item of items) if (item.x >= start) item.x += rewind;
    }
    retryWind.missed = false;
    retryWind.dodges = [{}, {}];
    flashRunner("复活扇 · 重试风廊", "#7beaff");
  } else {
    clearReviveDangerZone();
  }
  playShieldBreakSound();
  updateScore();
  if (typeof updateSecretProgressBar === "function") {
    updateSecretProgressBar();
  }
  return true;
}

function hasReviveInvincible() {
  const now = state.elapsed;
  return now < state.wdReviveInvincibleUntil || now < state.ljwLandingInvincibleUntil;
}

function hasLjwDash() {
  return state.ljwDashActive;
}

function activateLjwDash() {
  if (
    !state.started ||
    !state.running ||
    state.paused ||
    !state.secretReady ||
    state.inSecretRealm ||
    state.ljwDashActive ||
    state.sceneTransitionPhase !== "none"
  ) {
    return;
  }

  state.secretReady = false;
  state.secretCharge = 0;
  state.ljwDashActive = true;
  state.ljwDashDistance = 0;
  state.ljwDashStartY = player.y;
  state.ljwDashSavedSpeed = state.speed;
  state.downPressed = false;
  player.vy = 0;
  player.y = ljwDashFlyY;
  player.onGround = false;
  player.jumpsUsed = 0;
  player.slideBlend = 0;
  playSkillAudio();
  if (typeof updateSecretProgressBar === "function") {
    updateSecretProgressBar();
  }
}

function finishLjwDash() {
  if (!state.ljwDashActive) {
    return;
  }
  state.ljwDashActive = false;
  state.ljwDashDistance = 0;
  state.speed = state.ljwDashSavedSpeed;
  state.prevSpeed = state.speed;
  state.ljwLandingInvincibleUntil = state.elapsed + ljwLandingInvincibleMs;
  player.y = safeLandingY();
  player.vy = 0;
  player.onGround = true;
  player.jumpsUsed = 0;
  player.slideBlend = 0;
  clearLjwDashLandingZone();
  playShieldBreakSound();
  if (typeof updateSecretProgressBar === "function") {
    updateSecretProgressBar();
  }
}

function clearLjwDashLandingZone() {
  const hb = playerHitbox();
  const centerX = hb.x + hb.w * 0.5;
  const centerY = hb.y + hb.h * 0.5;
  removeDangerItemsNearPoint(obstacles, centerX, centerY, ljwDashClearRadius);
  removeDangerItemsNearPoint(cannonballs, centerX, centerY, ljwDashClearRadius);
}

function removeDangerItemsNearPoint(items, centerX, centerY, radius) {
  const radiusSq = radius * radius;
  for (let i = items.length - 1; i >= 0; i -= 1) {
    const item = items[i];
    const itemCenterX = item.r ? item.x : item.x + item.w / 2;
    const itemCenterY = item.r ? item.y : item.y + item.h / 2;
    const dx = itemCenterX - centerX;
    const dy = itemCenterY - centerY;
    if (dx * dx + dy * dy <= radiusSq) {
      items.splice(i, 1);
    }
  }
}

function clearReviveDangerZone() {
  const left = player.x - 120;
  const right = player.x + 520;
  removeDangerItemsInRange(obstacles, left, right);
  removeDangerItemsInRange(cannonballs, left, right);
}

function removeDangerItemsInRange(items, left, right) {
  for (let i = items.length - 1; i >= 0; i -= 1) {
    const item = items[i];
    if (item.type === "wind") continue;
    const itemLeft = item.x - (item.r || 0);
    const itemRight = item.x + (item.w || item.r * 2 || 0);
    if (itemRight > left && itemLeft < right) {
      items.splice(i, 1);
    }
  }
}

function enterSecretRealm() {
  const skill = getCurrentCharacterConfig();
  if (
    !state.started ||
    !state.running ||
    state.paused ||
    !state.secretReady ||
    state.inSecretRealm ||
    skill.skillType !== "dream" ||
    state.sceneTransitionPhase !== "none"
  ) {
    return;
  }

  startSecretRealm();
}

function startSecretRealm() {
  state.inSecretRealm = true;
  state.secretReady = false;
  state.secretCharge = 0;
  state.secretDistance = 0;
  state.secretCoinTimer = 0;
  state.secretSavedSceneIndex = state.sceneIndex;
  state.sandstormUntil = state.sandstormWarningUntil = 0;
  alarmAudio.pause();
  state.sceneIndex = secretSceneIndex >= 0 ? secretSceneIndex : state.sceneIndex;
  state.sceneTransitionPhase = "none";
  obstacles.length = 0;
  cliffs.length = 0;
  powerups.length = 0;
  cannonballs.length = 0;
  coins.length = 0;
  roads.length = 0;
  state.shieldHits = 0;
  state.shieldUntil = 0;
  state.shieldVisual = "ring";
  for (let i = 0; i < 8; i++) {
    addSecretCoinColumn(canvas.width + 40 - i * secretCoinSpacing);
  }
  playDreamAudio();
  updateScore();
  if (typeof updateSecretProgressBar === "function") {
    updateSecretProgressBar();
  }
}

function exitSecretRealm() {
  dreamAudio.pause();
  if (!state.inSecretRealm) {
    return;
  }
  state.inSecretRealm = false;
  state.secretDistance = 0;
  state.secretCoinTimer = 0;
  state.sceneIndex = state.secretSavedSceneIndex;
  coins.length = 0;
  updateScore();
  if (typeof updateSecretProgressBar === "function") {
    updateSecretProgressBar();
  }
}

function hasShield() {
  return state.shieldHits > 0 && state.elapsed < state.shieldUntil;
}

function consumeShield() {
  state.shieldHits = 0;
  state.shieldUntil = 0;
  state.shieldVisual = "ring";
}

function activateShield(durationMs = shieldDurationMs, visual = "ring", soundType = "protect") {
  const shieldDuration = state.characterId === "csy" ? durationMs + csyPowerupBonusMs : durationMs;
  if (hasShield() && state.shieldVisual === "pdh" && visual !== "pdh") {
    state.shieldUntil += activeShieldPickupBonusMs;
    playShieldAudio();
    return;
  }
  state.shieldHits = 1;
  state.shieldUntil = state.elapsed + shieldDuration;
  state.shieldVisual = visual;
  if (soundType === "skill") {
    playSkillAudio();
    return;
  }
  playShieldAudio();
}

function getCurrentMaxJumps() {
  return state.characterId === "csy" && state.secretReady ? 3 : maxJumps;
}

function addCsySlideCharge(deltaMs) {
  if (state.characterId !== "csy" || state.secretReady) {
    return;
  }
  state.secretCharge = Math.min(
    csySlideChargeMax,
    state.secretCharge + (csySlideChargePerSecond * deltaMs) / 1000
  );
  state.secretReady = state.secretCharge >= csySlideChargeMax;
  if (typeof updateSecretProgressBar === "function") {
    updateSecretProgressBar();
  }
}

function queuePlunge() {
  if (player.onGround || !player.jumpsUsed) return;
  const attack = state.boss?.attack;
  if ((attack?.type === "drum" && attack.missedAt == null && attack.stomps < drums.count) ||
      (attack?.type === "core" && !attack.scored)) attack.plunge = true;
}

function jump() {
  if (state.tutorial?.feedback === "retry") return;
  if (!state.running || state.paused || player.jumpsUsed >= getCurrentMaxJumps()) {
    return;
  }
  const airborneJump = player.jumpsUsed > 0;
  const consumesCsyTripleJump = state.characterId === "csy" && player.jumpsUsed === 2 && state.secretReady;
  if (hasLjwDash()) return;
  player.slideBlend = 0;
  state.lastJumpAt = state.elapsed;
  player.jumpFromY = player.y;
  flashRunner("", "#81fff3");
  player.vy = airborneJump ? doubleJumpPower : jumpPower;
  player.onGround = false;
  player.jumpsUsed += 1;
  // The tall worm tracks takeoff during the green window. Keep the interval
  // between the first jump and the breach consistent for slower reactions.
  const attack = state.boss?.attack;
  if (!airborneJump && attack?.type === "surge" && attack.remaining > 150 &&
      attack.remaining <= attack.spec.firstCue && !attack.locked) {
    attack.locked = true;
    attack.remaining = attack.spec.firstCue;
  }
  if (airborneJump) takeWindJump();
  if (consumesCsyTripleJump) {
    state.secretReady = false;
    state.secretCharge = 0;
    if (typeof updateSecretProgressBar === "function") {
      updateSecretProgressBar();
    }
  }
  playJumpSound(airborneJump);
}
