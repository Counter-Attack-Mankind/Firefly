const developerMenu = document.getElementById("developerMenu");
const testSpeed = document.getElementById("testSpeed");
const testBoxes = document.getElementById("testBoxes");
let resumeAfterMenu = false;

function addTestChoice(index, boss, challenge = false) {
  const { id, name } = sceneThemes[index];
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.scene = id;
  if (challenge) {
    button.textContent = courseChallenges[id].name;
  } else if (boss) {
    const portrait = document.createElement("span");
    portrait.className = "test-portrait";
    portrait.dataset.id = id;
    button.append(portrait, chasePatterns[id].name);
  } else {
    const preview = document.createElement("canvas");
    preview.width = 240;
    preview.height = 105;
    const context = preview.getContext("2d");
    context.scale(0.25, 0.25);
    paintPanorama(context, 0, id);
    button.append(preview, name);
  }
  button.addEventListener("click", () => startDeveloperRun({ index, boss, challenge }));
  document.getElementById(challenge ? "testChallenges" : boss ? "testBosses" : "testMaps").append(button);
}

function openDeveloperMenu() {
  if (developerMenu.open || state.settlementVisible) return;
  if (!document.getElementById("entryPrompt").classList.contains("is-hidden")) return;
  resumeAfterMenu = state.running && !state.paused;
  if (resumeAfterMenu) setRunPaused(true);
  if (!document.getElementById("testMaps").childElementCount) {
    for (const index of sceneOrder) {
      addTestChoice(index, false);
      addTestChoice(index, true);
      addTestChoice(index, false, true);
    }
    addTestChoice(secretSceneIndex, false);
  }
  const test = state.developerRun;
  if (test) testSpeed.value = String(test.speed);
  document.getElementById("testCharacter").textContent = getCurrentCharacterConfig().name;
  document.getElementById("testNotice").textContent = state.running && !test
    ? "选择场景将结束当前游戏。测试不计入最高分和排行榜。"
    : "选择场景直接开跑，测试不计榜。F2 切换场景，R 重新测试。";
  document.getElementById("exitTest").hidden = !test;
  document.getElementById("repeatTest").hidden = !test;
  testBoxes.checked = state.debugDistances;
  for (const button of developerMenu.querySelectorAll("[data-scene]")) {
    const active = test && sceneThemes[test.index].id === button.dataset.scene &&
      test.boss === (button.parentElement.id === "testBosses") &&
      test.challenge === (button.parentElement.id === "testChallenges");
    button.setAttribute("aria-pressed", String(!!active));
  }
  developerMenu.showModal();
}

function closeDeveloperMenu() {
  developerMenu.close();
  if (resumeAfterMenu && state.paused) {
    if (document.hidden) showPauseMenu();
    else setRunPaused(false);
  }
  resumeAfterMenu = false;
}

function startDeveloperRun({ index, boss, challenge = false, speed = 6.6 }) {
  const originalDebug = state.developerRun?.originalDebug ?? state.debugDistances;
  if (developerMenu.open) {
    speed = Number(testSpeed.value);
    state.debugDistances = testBoxes.checked;
    developerMenu.close();
  }
  resumeAfterMenu = false;
  window.parent?.postMessage({ type: "stickman:start" }, window.location.origin);
  unlockAudio();
  resetGame({ test: { index, boss, challenge, speed, originalDebug } });
  if (index === secretSceneIndex) {
    startSecretRealm();
  } else {
    state.sceneIndex = index;
    state.nextSceneIndex = pickNextSceneIndex(index);
    if (challenge) {
      spawnChallenge(sceneThemes[index].id, canvas.width + 12);
      state.challengeCount = 1;
    } else if (boss) {
      // Enter the normal chase with an empty course. Escape still advances the scene.
      state.nextSceneDistance = 0;
      updateBossChase(0);
    }
  }
  updateTutorialPanel();
  updateDebugDistanceButton();
  updateScore();
  updateSecretProgressBar();
}

developerMenu.addEventListener("cancel", event => {
  event.preventDefault();
  closeDeveloperMenu();
});
document.getElementById("developerButton").addEventListener("click", openDeveloperMenu);
document.getElementById("testMenuButton").addEventListener("click", openDeveloperMenu);
document.getElementById("closeDeveloper").addEventListener("click", closeDeveloperMenu);
document.getElementById("repeatTest").addEventListener("click", () => startDeveloperRun(state.developerRun));
document.getElementById("exitTest").addEventListener("click", returnToMainMenu);
testBoxes.addEventListener("change", () => {
  if (!state.developerRun) return;
  state.debugDistances = testBoxes.checked;
  updateDebugDistanceButton();
});
