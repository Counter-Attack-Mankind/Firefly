function updateScore() {
  const high = !player.onGround && !hasLjwDash() && player.y < 174;
  document.body.classList.toggle("over-score", high && player.x >= 315);
  document.body.classList.toggle("over-meter", high && player.x < 315);
  const score = Math.floor(state.score);
  const distance = Math.floor(state.distance);
  const now = state.elapsed;
  const shieldText = hasShield() ? ` | 护盾 ${Math.ceil((state.shieldUntil - now) / 1000)}s` : "";
  const next = leaderboardEntries.findLast(e => e.score >= score);
  const target = !state.developerRun && next && canvas.clientWidth >= 600 ? ` · 距总榜第 ${leaderboardEntries.indexOf(next) + 1} 名 ${next.score - score + 1} 分` : "";
  const label = `${getCurrentSceneTheme().name}  ${distance} m   /   ${score} 分${target}`;
  const streak = state.combo > 1 ? "连收 ×" + state.combo : "最佳 " + state.highScore;
  const dodge = canvas.clientWidth > 560 ? "  ·  惊险！" + state.perfectCount : "";
  const detail = `◆ ${state.collected}   ${streak}${shieldText}${dodge}`;
  const text = label + "\n" + detail;
  if (scoreEl.textContent !== text) scoreEl.textContent = text;
  scoreEl.classList.toggle("is-double-score", hasDoubleScore() && state.characterId === "js");
}

function updatePauseButton() {
  const pauseButton = document.getElementById("pauseButton");
  if (!pauseButton) {
    return;
  }
  pauseButton.hidden = !state.running;
  pauseButton.title = "暂停游戏 (Esc / P)";
}

function updateDebugDistanceButton() {
  const debugButton = document.getElementById("debugDistanceButton");
  if (!debugButton) {
    return;
  }
  debugButton.classList.toggle("is-active", state.debugDistances);
  debugButton.setAttribute("aria-pressed", state.debugDistances ? "true" : "false");
}

function updateMobileControlsButton() {
  const mobileButton = document.getElementById("mobileControlsButton");
  const mobileControls = document.getElementById("mobileControls");
  if (!mobileButton || !mobileControls) {
    return;
  }
  mobileButton.classList.toggle("is-active", state.mobileControls);
  mobileButton.setAttribute("aria-pressed", state.mobileControls ? "true" : "false");
  mobileButton.textContent = state.mobileControls ? "触控开" : "触控关";
  mobileControls.classList.toggle("is-active", state.mobileControls);
  mobileControls.setAttribute("aria-hidden", state.mobileControls ? "false" : "true");
}

function setMobileControlsEnabled(enabled) {
  state.mobileControls = enabled;
  state.downPressed = false;
  updateMobileControlsButton();
}

function enterCharacterSelectPage() {
  document.getElementById("entryPrompt")?.classList.add("is-hidden");
  updateCharacterSelectState();
}

function restartRun() {
  if (state.developerRun) {
    startDeveloperRun(state.developerRun);
    return;
  }
  if (state.tutorial) {
    startLesson(state.tutorial.index, true);
    return;
  }
  window.parent?.postMessage({ type: "stickman:start" }, window.location.origin);
  unlockAudio();
  resetGame();
  playStartSound();
}

function updateSecretProgressBar() {
  const progressFill = document.getElementById("secretProgressFill");
  const progressText = document.getElementById("secretProgressText");
  const progressHint = document.getElementById("secretProgressHint");
  const progressRoot = document.querySelector(".secret-progress");
  const skillName = document.querySelector(".secret-progress-topline span:first-child");
  const skillOrb = document.querySelector(".secret-progress-orb span");
  const mobileSkillButton = document.getElementById("mobileSkillButton");
  const skill = getCurrentCharacterConfig();
  const wdUsesLeft = state.characterId === "wd" ? Math.max(0, wdSkillMaxUses - state.wdSkillUseCount) : null;
  const wdLocked = state.characterId === "wd" && wdUsesLeft <= 0;
  const progress = state.inSecretRealm
    ? Math.min(100, Math.floor((state.secretDistance / secretRealmDistance) * 100))
    : hasLjwDash()
      ? Math.min(100, Math.floor((state.ljwDashDistance / ljwDashDistance) * 100))
    : skill.skillType === "passive"
      ? 100
    : skill.skillType === "slideCharge"
      ? Math.min(100, Math.floor((state.secretCharge / skill.chargeMax) * 100))
    : wdLocked
      ? 0
    : Math.min(100, Math.floor((state.secretCharge / skill.chargeMax) * 100));

  if (progressFill) {
    progressFill.style.width = `${progress}%`;
  }
  if (skillName) {
    skillName.textContent = skill.skillName;
  }
  if (skillOrb) {
    skillOrb.textContent = skill.skillOrb;
  }
  if (progressText) {
    progressText.textContent = state.inSecretRealm
      ? `${Math.floor(state.secretDistance)} / ${secretRealmDistance}m`
      : hasLjwDash()
        ? `${Math.floor(state.ljwDashDistance)} / ${ljwDashDistance}m`
      : wdLocked
        ? `剩余 0 / ${wdSkillMaxUses}`
      : state.characterId === "wd"
        ? `${Math.floor(state.secretCharge)} / ${skill.chargeMax} | 剩余 ${wdUsesLeft} / ${wdSkillMaxUses}`
      : skill.skillType === "passive"
        ? "被动"
      : skill.skillType === "slideCharge"
        ? `${Math.floor(state.secretCharge)} / ${skill.chargeMax}`
      : `${Math.floor(state.secretCharge)} / ${skill.chargeMax}`;
  }
  const blocked = state.sceneTransitionPhase !== "none" && (skill.skillType === "dream" || skill.skillType === "dash");
  if (progressHint) {
    progressHint.textContent = blocked
      ? "能量保留 · 换景后可用"
      : state.inSecretRealm
      ? "秘境奔跑中"
      : hasLjwDash()
        ? "飞行冲刺中"
      : wdLocked
        ? "复活扇次数已用完"
      : state.characterId === "wd" && state.secretReady
        ? `${skill.readyText}（剩余 ${wdUsesLeft} 次）`
      : state.characterId === "wd"
        ? `${skill.chargingText}（剩余 ${wdUsesLeft} 次）`
      : skill.skillType === "passive"
        ? skill.chargingText
      : skill.skillType === "slideCharge"
        ? state.secretReady
          ? skill.readyText
          : skill.chargingText
      : hasDoubleScore()
        ? `双倍得分 ${Math.ceil((state.doubleScoreUntil - state.elapsed) / 1000)}s`
      : state.secretReady
        ? skill.readyText
        : skill.chargingText;
  }
  progressRoot?.classList.toggle("is-csy-charge", skill.skillType === "slideCharge");
  const ready = state.secretReady && !state.inSecretRealm && !wdLocked && !blocked;
  progressRoot?.classList.toggle("is-ready", ready);
  progressRoot?.classList.toggle("is-active", state.inSecretRealm || hasLjwDash());
  if (mobileSkillButton) {
    mobileSkillButton.style.setProperty("--skill-progress", progress);
    mobileSkillButton.classList.toggle("is-csy-charge", skill.skillType === "slideCharge");
    mobileSkillButton.classList.toggle("is-ready", ready);
    mobileSkillButton.classList.toggle("is-active", state.inSecretRealm || hasLjwDash());
  }
}

function getCurrentCharacterConfig() {
  return characterConfigs[state.characterId] || characterConfigs.lsj;
}

function getCharacterList() {
  return Object.values(characterConfigs);
}

function updateCharacterCardsActive() {
  const locked = state.started && state.running;
  document.querySelectorAll(".character-card").forEach((card) => {
    const active = card.getAttribute("data-character-id") === state.characterId;
    card.classList.toggle("is-active", active);
    card.disabled = locked;
    card.setAttribute("aria-pressed", String(active));
  });
}

function updateCharacterPreview() {
  const character = getCurrentCharacterConfig();
  const characterSelect = document.getElementById("characterSelect");
  const previewName = document.getElementById("characterPreviewName");
  const previewIntro = document.getElementById("characterPreviewIntro");
  const skillTitle = document.getElementById("characterSkillTitle");
  const skillDescription = document.getElementById("characterSkillDescription");
  if (previewName) {
    const role = document.createElement("small");
    role.textContent = runnerLooks[character.id].title;
    role.style.color = runnerLooks[character.id].trim;
    previewName.replaceChildren(character.name, role);
  }
  if (previewIntro) {
    previewIntro.textContent = character.intro || "";
  }
  if (skillTitle) {
    skillTitle.textContent = character.skillName;
  }
  if (skillDescription) {
    skillDescription.textContent = character.skillDescription || character.readyText;
  }
  if (characterSelect) {
    characterSelect.dataset.characterId = character.id;
  }
}

function renderCharacterCards() {
  const options = document.getElementById("characterOptions");
  if (!options) {
    return;
  }
  const pageItems = getCharacterList();
  options.innerHTML = pageItems
    .map((character) => {
      const activeClass = character.id === state.characterId ? " is-active" : "";
      const chargeText = character.skillType === "passive"
        ? "被动能力"
        : character.skillType === "slideCharge"
          ? "下铲充能"
          : `${character.chargeMax} 枚金币`;
      return `
        <button class="character-card${activeClass}" type="button" data-character-id="${character.id}">
          <canvas width="160" height="160" aria-hidden="true"></canvas>
          <span>${character.name}</span>
          <small>${character.skillName}</small>
          <em>${chargeText}</em>
        </button>
      `;
    })
    .join("");
  options.querySelectorAll("canvas").forEach((canvas, index) => {
    const character = pageItems[index];
    const portrait = headImages[character.id];
    const g = canvas.getContext("2d");
    const redraw = () => {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.setTransform(2.18, 0, 0, 2.18, 80, 94);
      g.lineCap = g.lineJoin = "round";
      drawRunnerPortrait(g, character, 0);
    };
    redraw();
    if (!portrait.complete) portrait.addEventListener("load", redraw, { once: true });
  });
  updateCharacterCardsActive();
}

function setCharacter(characterId) {
  if (state.started && state.running) {
    return;
  }
  const character = characterConfigs[characterId] || characterConfigs.lsj;
  posePreview = null;
  state.characterId = character.id;
  state.secretCharge = 0;
  state.secretReady = false;
  updateCharacterCardsActive();
  updateCharacterPreview();
  updateSecretProgressBar();
}

function updateCharacterSelectState() {
  const locked = state.started && state.running;
  const characterSelect = document.getElementById("characterSelect");
  const entryActive = !document.getElementById("entryPrompt")?.classList.contains("is-hidden");
  const canChooseCharacter =
    !state.started ||
    (state.started && !state.running && state.scoreSubmitted && !state.settlementVisible);
  const visible = !locked && !entryActive && !state.deathReviewActive && canChooseCharacter;
  characterSelect?.classList.toggle("is-active", visible);
  characterSelect?.setAttribute("aria-hidden", visible ? "false" : "true");
  document.querySelectorAll(".character-card").forEach((card) => {
    card.disabled = locked;
  });
  const startButton = document.getElementById("characterStartButton");
  if (startButton) {
    startButton.disabled = locked;
  }
}

function returnToEntryPrompt() {
  if (state.started && state.running) {
    return;
  }
  document.getElementById("entryPrompt")?.classList.remove("is-hidden");
  updateCharacterSelectState();
}

window.addEventListener("blur", () => { state.downPressed = false; });

let lastScreen = "";
function loop(timestamp) {
  updateResumeCountdown(timestamp);
  if (!state.lastTime) {
    state.lastTime = timestamp;
  }
  const deltaMs = timestamp - state.lastTime;
  state.lastTime = timestamp;

  if (state.running && !state.paused) {
    // A fixed physics step keeps jumping and slide effects consistent across refresh rates.
    state.frameBudget += Math.min(deltaMs, 80) * lessonRate(deltaMs);
    while (state.frameBudget >= 1000 / 60 && state.running) {
      state.frameBudget -= 1000 / 60;
      update(1000 / 60);
    }
    updateControlCue();
    if (state.tutorial) updateTutorialPanel();
    else {
      updateScore();
      updateSecretProgressBar();
    }
  }
  if (state.started && !state.running && !state.deathReviewActive) releaseGamePageLock();
  leaderboardTrackGameOver();
  const screen = [state.started, state.running, state.paused, state.deathReviewActive, state.settlementVisible, !!state.developerRun].join();
  if (screen !== lastScreen) {
    lastScreen = screen;
    document.getElementById("testMenuButton").hidden = !state.developerRun;
    document.body.classList.toggle("review", state.deathReviewActive);
    document.body.classList.toggle("playing", state.running || state.deathReviewActive);
    updatePauseButton();
    updateMobileControlsButton();
    updateCharacterSelectState();
  }
  if (state.running || state.deathReviewActive) draw();
  else if (!state.settlementVisible) {
    drawPanorama(timestamp * 0.075, "city");
    drawCharacterPreview(timestamp);
  }
  requestAnimationFrame(loop);
}

function startGame(practice = false) {
  if (state.running || (state.started && !practice)) {
    return;
  }
  window.parent?.postMessage({ type: "stickman:start" }, window.location.origin);
  unlockAudio();
  resetGame();
  if (practice) startLesson(0);
  updateTutorialPanel();
  playStartSound();
}

document.getElementById("practiceButton").addEventListener("click", () => startGame(true));
document.getElementById("skipLesson").addEventListener("click", returnToMainMenu);

function releaseGamePageLock(score = Math.floor(state.score)) {
  if (state.lockReleasedForRun) {
    return;
  }
  state.lockReleasedForRun = true;
  window.parent?.postMessage(
    { type: "stickman:game-over", score: state.developerRun ? 0 : score },
    window.location.origin
  );
}

function handleJumpInput() {
  if (!state.started) {
    startGame();
    return;
  }
  if (state.paused) {
    return;
  }
  unlockAudio();
  jump();
}

// A portrait phone renders the 960px world at roughly one third size.
// Keep the current instruction and health at a readable size outside the world.
const compactScreen = window.matchMedia("(max-width: 560px) and (min-height: 415px)");
const compactStatus = document.getElementById("compactStatus");

function useCompactStatus() {
  return compactScreen.matches && !state.tutorial && state.running;
}

function updateCompactStatus() {
  const boss = state.boss?.phase === "drain" ? null : state.boss;
  const scene = getCurrentSceneTheme().id;
  const obstacle = obstacles.find(o => o.challenge && !o.passed && !o.protected && o.x < canvas.width - 28);
  const storm = stormStatus();
  let name, action, progress, ready = false;
  if (boss) {
    const { attack, hp, pattern, phase } = boss;
    const max = scene === "desert" ? wormSeals : scene === "maze" ? nianHealth : pattern.waves.length;
    const amount = hp ?? boss.cleared;
    const title = scene === "desert" && hp === 1 && !attack?.scored ? "沙虫·狂怒" : pattern.name;
    name = title + "  " + amount + " / " + max;
    progress = amount / max;
    ready = !!bossActionCue(attack);
    if (phase === "retreat" || hp === 0) action = "逃脱成功";
    else if (phase === "intro") action = "追逐开始";
    else if (scene === "desert") action = wormInstruction(attack);
    else if (scene === "maze") action = nianInstruction(attack);
    else action = helicopterInstruction(boss);
  } else if (roads.some(r => r.fork && bridgeJumpDue(r))) {
    name = "悬空高桥";
    action = "↑ 现在起跳";
    ready = true;
    progress = 1;
  } else if (obstacle) {
    name = obstacle.name;
    action = challengeHint(obstacle);
    ready = !!challengeCue(obstacle);
    progress = (canvas.width - obstacle.x) / (canvas.width - player.x + obstacle.w);
  } else if (storm) {
    name = storm.title;
    action = storm.hint;
    progress = storm.warning ? 1 - storm.progress : storm.progress;
  } else if (state.inSecretRealm || hasLjwDash()) {
    const dream = state.inSecretRealm;
    const length = dream ? secretRealmDistance : ljwDashDistance;
    const left = length - (dream ? state.secretDistance : state.ljwDashDistance);
    name = dream ? "秘境冲刺" : "飞行冲刺";
    action = "剩余 " + Math.max(0, Math.ceil(left)) + " m";
    progress = left / length;
  } else {
    const left = state.nextSceneDistance - state.distance;
    name = chasePatterns[scene].name;
    action = state.sceneTransitionPhase === "fade" ? "逃脱成功" :
      left > 0 ? "距追逐战 " + Math.ceil(left) + " m" : "即将追逐";
    progress = 1 - left / sceneLength;
  }
  const [image, label, instruction, meter] = compactStatus.children;
  const icon = storm || obstacle || state.inSecretRealm || hasLjwDash() ? "" : scene;
  if (image.dataset.id !== icon) image.dataset.id = icon;
  if (label.textContent !== name) label.textContent = name;
  if (instruction.textContent !== action) instruction.textContent = action;
  compactStatus.classList.toggle("is-cue", ready);
  const width = Math.round(Math.max(0, Math.min(1, progress)) * 100) + "%";
  if (meter.style.width !== width) meter.style.width = width;
}

function updateControlCue() {
  if (!state.mobileControls) return;
  const controls = document.getElementById("mobileControls");
  let cue = "";
  if (state.tutorial) {
    if (!state.tutorial.feedback) cue = lessonCue();
  } else if (state.boss?.attack) {
    cue = bossActionCue(state.boss.attack);
  } else {
    const encounter = obstacles.find(o => o.challenge && !o.passed && !o.protected);
    if (encounter) cue = challengeCue(encounter);
    if (!cue && roads.some(r => r.fork && bridgeJumpDue(r))) cue = "now";
  }
  const slide = cue === "plunge" || cue === "slide" || state.tutorial?.lesson.slide || state.boss?.attack?.spec.high;
  const action = cue ? (slide ? "slide" : "jump") : "";
  if (controls.dataset.cue !== action) controls.dataset.cue = action;
}

function pressSlide() {
  state.downPressed = true;
  // Touch down and release may both arrive between two simulation steps.
  queuePlunge();
}

window.addEventListener("keydown", (e) => {
  if (!developerMenu.open && state.running && (e.key === "Escape" || e.code === "KeyP")) {
    e.preventDefault();
    if (!e.repeat) togglePause();
    return;
  }
  if (pauseMenu.open) return;
  if (e.code === "F2" && !state.settlementVisible) {
    e.preventDefault();
    if (!e.repeat) developerMenu.open ? closeDeveloperMenu() : openDeveloperMenu();
    return;
  }
  if (developerMenu.open) return;
  const target = e.target;
  if (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target?.isContentEditable
  ) {
    return;
  }
  if (e.repeat) {
    if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault();
    return;
  }
  if (state.started && (state.deathReviewActive || state.settlementVisible) && e.code === "KeyR") {
    e.preventDefault();
    restartRun();
    return;
  }
  if (!state.running && !state.deathReviewActive && target instanceof HTMLButtonElement) return;
  if (!document.getElementById("entryPrompt").classList.contains("is-hidden")) return;
  if (!state.running && !state.deathReviewActive && !state.settlementVisible) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    state.started ? restartRun() : startGame();
    return;
  }
  if (!state.running && state.deathReviewActive) {
    e.preventDefault();
    dismissDeathReview();
    return;
  }
  if (e.key.toLowerCase() === "e") {
    e.preventDefault();
    useChargedSkill();
    return;
  }
  if (e.key.toLowerCase() === "r") {
    e.preventDefault();
    restartRun();
    return;
  }
  if (!state.running) return;
  if (state.paused) {
    e.preventDefault();
    return;
  }
  if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
    e.preventDefault();
    handleJumpInput();
  } else if (e.code === "ArrowDown" || e.code === "KeyS") {
    e.preventDefault();
    pressSlide();
  }
});

window.addEventListener("keyup", (e) => {
  if (e.code === "ArrowDown" || e.code === "KeyS") {
    e.preventDefault();
    state.downPressed = false;
  }
});

window.addEventListener("message", (event) => {
  if (event.origin !== window.location.origin) {
    return;
  }
  if (event.source !== window.parent) return;
  if (event.data?.type === "stickman:toggle-pause") {
    if (!developerMenu.open) togglePause();
    return;
  }
  if (event.data?.type !== "stickman:parent-fullscreen") {
    return;
  }
  const active = Boolean(event.data.active);
  if (!active && document.body.classList.contains("parent-fullscreen-mode") && !state.paused) showPauseMenu();
  const mode = event.data.mode || "mobile";
  document.body.classList.toggle("parent-fullscreen-mode", active);
  document.body.classList.toggle("parent-desktop-fullscreen-mode", active && mode === "desktop");
  document.body.classList.toggle("parent-mobile-fullscreen-mode", active && mode === "mobile");
  setMobileControlsEnabled(active ? mode === "mobile" : matchMedia("(pointer: coarse), (max-width: 560px)").matches);
});

canvas.addEventListener("pointerdown", () => {
  if (state.running) {
    handleJumpInput();
    return;
  }
  if (state.started && !state.running && state.deathReviewActive) {
    dismissDeathReview();
    return;
  }
  if (state.started && !state.running) {
    updateCharacterSelectState();
    return;
  }
  if (!state.started) {
    updateCharacterSelectState();
  }
});

document.getElementById("debugDistanceButton")?.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  event.stopPropagation();
  state.debugDistances = !state.debugDistances;
  updateDebugDistanceButton();
});

document.getElementById("mobileControlsButton")?.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  event.stopPropagation();
  setMobileControlsEnabled(!state.mobileControls);
});

function requestGameFullscreen(mobile) {
  if (window.parent !== window) {
    const type = mobile ? "stickman:request-fullscreen" : "stickman:request-desktop-fullscreen";
    window.parent.postMessage({ type }, window.location.origin);
  } else {
    setMobileControlsEnabled(mobile);
    document.documentElement.requestFullscreen?.().catch(() => {});
  }
  enterCharacterSelectPage();
}

document.getElementById("entryFullscreenButton")?.addEventListener("click", (event) => {
  event.preventDefault();
  requestGameFullscreen(true);
});

document.getElementById("entryDesktopFullscreenButton")?.addEventListener("click", (event) => {
  event.preventDefault();
  requestGameFullscreen(false);
});

document.getElementById("entryIgnoreButton")?.addEventListener("click", (event) => {
  event.preventDefault();
  enterCharacterSelectPage();
});

document.getElementById("exitMobileButton")?.addEventListener("click", () => {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else window.parent.postMessage({ type: "stickman:exit-fullscreen" }, window.location.origin);
});

function bindMobileActionButton(buttonId, handlers) {
  const button = document.getElementById(buttonId);
  if (!button) {
    return;
  }
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    event.stopPropagation();
    button.setPointerCapture?.(event.pointerId);
    button.classList.add("is-pressed");
    handlers.down?.();
  });
  const release = (event) => {
    event.preventDefault();
    event.stopPropagation();
    button.classList.remove("is-pressed");
    handlers.up?.();
  };
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", () => {
    button.classList.remove("is-pressed");
    handlers.up?.();
  });
}

bindMobileActionButton("mobileJumpButton", {
  down: () => handleJumpInput()
});

bindMobileActionButton("mobileSlideButton", {
  down: () => {
    if (!state.started) {
      startGame();
      return;
    }
    if (!state.paused) {
      pressSlide();
    }
  },
  up: () => {
    state.downPressed = false;
  }
});

bindMobileActionButton("mobileSkillButton", {
  down: () => {
    if (!state.started) {
      startGame();
      return;
    }
    unlockAudio();
    useChargedSkill();
  }
});

document.getElementById("characterSelect")?.addEventListener("pointerdown", (event) => {
  event.stopPropagation();
});

for (const button of document.querySelectorAll("[data-pose]")) {
  button.addEventListener("click", () => previewAction(button.dataset.pose));
}

document.getElementById("characterOptions")?.addEventListener("click", (event) => {
  const target = event.target;
  const card = target instanceof Element ? target.closest(".character-card") : null;
  if (!card) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  unlockAudio();
  playTone(510, 85, "sine", 0.05, 760);
  setCharacter(card.getAttribute("data-character-id") || "lsj");
});

document.getElementById("characterBackButton")?.addEventListener("click", (event) => {
  event.preventDefault();
  event.stopPropagation();
  returnToEntryPrompt();
});

document.getElementById("characterStartButton")?.addEventListener("click", (event) => {
  event.preventDefault();
  event.stopPropagation();
  if (state.started && !state.running) {
    restartRun();
    return;
  }
  startGame();
});

pdhSkillImage.addEventListener("error", () => {
  const character = getCurrentCharacterConfig();
  if (!character.fallbackShieldSkillImageSrc || pdhSkillImage.src.endsWith(character.fallbackShieldSkillImageSrc)) {
    return;
  }
  pdhSkillImage.src = character.fallbackShieldSkillImageSrc;
});

wdSkillImage.addEventListener("error", () => {
  wdSkillImage.src = "";
});

setMobileControlsEnabled(matchMedia("(pointer: coarse), (max-width: 560px)").matches);
document.getElementById("debugDistanceButton").hidden = !location.search.includes("debug");
document.getElementById("retryButton").addEventListener("click", restartRun);
renderCharacterCards();
setCharacter(state.characterId);
state.nextSceneIndex = pickNextSceneIndex(state.sceneIndex);
updateScore();
updatePauseButton();
updateDebugDistanceButton();
updateMobileControlsButton();
updateSecretProgressBar();
updateCharacterSelectState();
requestAnimationFrame(loop);
