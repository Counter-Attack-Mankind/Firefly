const pauseMenu = document.getElementById("pauseMenu");
const pauseChoices = document.getElementById("pauseChoices");
const countdown = document.getElementById("resumeCountdown");
const resumeNumber = document.getElementById("resumeNumber");
const resumeDuration = 3000;
let resumeAt = 0;

function setRunPaused(paused) {
  if (state.paused === paused) return;
  state.paused = paused;
  pauseRunAudio(paused);
  state.downPressed = false;
  state.lastTime = 0;
}

function showPauseMenu() {
  if (!state.running || developerMenu.open) return;
  setRunPaused(true);
  resumeAt = 0;
  countdown.hidden = true;
  pauseChoices.hidden = false;
  const context = state.tutorial ? "教学模式 · " + state.tutorial.lesson.name :
    (state.developerRun ? "开发者模式 · " : "") +
    (state.boss?.pattern.name ?? getCurrentSceneTheme().name) + " · " + Math.floor(state.distance) + " m";
  document.getElementById("pauseContext").textContent = context;
  if (!pauseMenu.open) pauseMenu.showModal();
  document.getElementById("resumeButton").focus({ preventScroll: true });
}

function closePauseMenu() {
  resumeAt = 0;
  if (pauseMenu.open) pauseMenu.close();
}

function beginResume() {
  if (!pauseMenu.open || resumeAt || document.hidden) return;
  pauseChoices.hidden = true;
  countdown.hidden = false;
  // Space is also the jump key. Keep focus off the cancel button until Tab.
  countdown.focus({ preventScroll: true });
  const now = performance.now();
  resumeAt = now + resumeDuration;
  updateResumeCountdown(now);
}

// Use real time while the simulation clock, cues and chase audio stay paused.
function updateResumeCountdown(now) {
  if (!resumeAt) return;
  const left = Math.min(resumeDuration, resumeAt - now);
  if (left <= 0) {
    closePauseMenu();
    setRunPaused(false);
    return;
  }
  const digit = String(Math.ceil(left / 1000));
  if (resumeNumber.textContent !== digit) resumeNumber.textContent = digit;
  resumeNumber.style.setProperty("--remaining", (left / resumeDuration * 100) + "%");
}

function togglePause() {
  if (pauseMenu.open && !resumeAt) beginResume();
  else showPauseMenu();
}

function returnToMainMenu() {
  closePauseMenu();
  if (developerMenu.open) developerMenu.close();
  pauseRunAudio(true);
  setBossAudio(null);
  releaseGamePageLock(0);
  if (state.developerRun) state.debugDistances = state.developerRun.originalDebug;
  state.developerRun = state.tutorial = state.boss = null;
  state.started = state.running = state.paused = state.deathReviewActive = false;
  state.downPressed = false;
  state.frameBudget = 0;
  updateTutorialPanel();
  updateDebugDistanceButton();
  updateCharacterSelectState();
}

pauseMenu.addEventListener("cancel", event => {
  event.preventDefault();
  togglePause();
});
document.getElementById("pauseButton").addEventListener("click", showPauseMenu);
document.getElementById("resumeButton").addEventListener("click", beginResume);
document.getElementById("cancelResume").addEventListener("click", showPauseMenu);
document.getElementById("homeButton").addEventListener("click", returnToMainMenu);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) showPauseMenu();
});
// Browsers may consume Escape themselves when leaving native full screen.
document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement && !state.paused) showPauseMenu();
});
