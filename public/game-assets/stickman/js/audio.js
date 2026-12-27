const voices = new Set();
const chaseSounds = {
  city: new Audio("audio/rotor.mp3"),
  maze: new Audio("audio/hooves.mp3"),
  desert: new Audio("audio/sandrun.mp3")
};
let bossLoop = null;

const effectLevels = {
  grid: 0.34, gong: 0.67, wind: 0.58,
  tremor: 0.82, burst: 0.82, maw: 0.7, crystal: 0.95,
  launch: 0.48, roar: 0.58, crackers: 0.95,
  "radio-tally": 0.35, "radio-laser": 0.27, "radio-rockets": 0.31, "radio-lost": 0.35,
  "laser-charge": 0.32, "laser-fire": 0.84, "war-drum": 1
};
const chaseEffects = Object.fromEntries(Object.keys(effectLevels).map(name =>
  [name, new Audio("audio/" + name + ".mp3")]));

function playChaseEffect(name, volume = effectLevels[name], rate = 1) {
  const sound = chaseEffects[name].cloneNode();
  sound.muted = muted;
  sound.volume = volume;
  sound.preservesPitch = false;
  sound.playbackRate = rate;
  voices.add(sound);
  sound.onended = sound.onerror = () => voices.delete(sound);
  sound.play().catch(() => voices.delete(sound));
}

function setBossAudio(scene) {
  const next = chaseSounds[scene] ?? null;
  if (bossLoop === next) return;
  if (bossLoop) {
    bossLoop.resumeOnPlay = false;
    bossLoop.pause();
  }
  bossLoop = next;
  if (!next) return;
  next.loop = true;
  next.currentTime = 0;
  next.volume = { city: 0.38, maze: 0.52, desert: 0.28 }[scene];
  next.play().catch(() => {});
}

const soundButton = document.getElementById("soundButton");
let muted = readPreference("stickman_muted") === "1";
function syncSound() {
  for (const sound of [bgmAudio, dreamAudio, alarmAudio, ...Object.values(chaseSounds), ...voices]) sound.muted = muted;
  soundButton.textContent = muted ? "静音" : "声音开";
  soundButton.setAttribute("aria-pressed", String(!muted));
}
syncSound();
soundButton.addEventListener("click", () => {
  muted = !muted;
  savePreference("stickman_muted", muted ? "1" : "0");
  syncSound();
  unlockAudio();
  playTone(680, 105, "sine", 0.045, 920);
});

function pauseRunAudio(paused) {
  for (const sound of [bgmAudio, dreamAudio, alarmAudio, ...Object.values(chaseSounds), ...voices]) {
    if (paused) {
      sound.resumeOnPlay = !sound.paused;
      sound.pause();
    } else if (sound.resumeOnPlay) {
      sound.play().catch(() => {});
    }
  }
}

let losePlayed = false; // 防止一帧内多次触发
let lastShieldAudioAt = 0;
let bgmStarted = false;

function getCharacterAudioSrc(fileName) {
  const character = getCurrentCharacterConfig();
  return character.assetBase ? `${character.assetBase}/${fileName}` : "";
}

function getCharacterAudioSources(baseName, fallbackSrc) {
  return [
    getCharacterAudioSrc(`${baseName}.mp3`),
    fallbackSrc
  ];
}

function playAudioWithFallback(sources, volume, label) {
  const queue = sources.filter(Boolean);

  function tryPlay(index) {
    if (index >= queue.length) {
      return;
    }
    const audio = new Audio(queue[index]);
    audio.muted = muted;
    voices.add(audio);
    audio.onended = () => voices.delete(audio);
    let advanced = false;
    const tryNext = () => {
      if (advanced) {
        return;
      }
      voices.delete(audio);
      advanced = true;
      tryPlay(index + 1);
    };
    audio.preload = "auto";
    audio.volume = volume;
    audio.addEventListener("error", tryNext, { once: true });
    audio.currentTime = 0;
    audio.play().catch(tryNext);
  }

  try {
    tryPlay(0);
  } catch (e) {
    console.warn(`${label}播放失败:`, e);
  }
}

function playLoseAudio() {
  if (losePlayed) return;
  losePlayed = true;

  playAudioWithFallback(getCharacterAudioSources("die", "audio/lose.mp3"), 0.7, "失败音效");
}
function playStartSound() {
  playAudioWithFallback(getCharacterAudioSources("begin", "audio/begin.mp3"), 0.6, "启动音效");
}

function playBgm(restart = false) {
  try {
    if (restart || !bgmStarted) {
      bgmAudio.currentTime = 0;
      bgmStarted = true;
    }
    bgmAudio.play().catch(() => {});
  } catch (e) {
    console.warn("背景音乐播放失败:", e);
  }
}

function stopBgm() {
  try {
    bgmAudio.pause();
  } catch (e) {
    console.warn("背景音乐暂停失败:", e);
  }
}

function playShieldAudio() {
  const now = performance.now();
  if (now - lastShieldAudioAt < 120) {
    return;
  }
  lastShieldAudioAt = now;
  playAudioWithFallback(getCharacterAudioSources("protect", "audio/protect.mp3"), 0.7, "护盾音效");
}
function playSkillAudio() {
  playAudioWithFallback(getCharacterAudioSources("skill", "audio/protect.mp3"), 0.7, "技能音效");
}

function ensureAudio() {
  if (audioCtx) {
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) {
    return;
  }
  audioCtx = new AC();
}

function unlockAudio() {
  ensureAudio();
  if (!audioCtx || audioUnlocked) {
    return;
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  audioUnlocked = true;
}

function playTone(freq, durationMs, type = "sine", volume = 0.08, slideTo = null) {
  if (muted || !audioCtx || !audioUnlocked) {
    return;
  }
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + durationMs / 1000);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + durationMs / 1000 + 0.02);
}

function playDrumHit(beat) {
  playChaseEffect("war-drum", [0, 0.44, 0.68, 1][beat], [1, 1.13, 1, 0.88][beat]);
  // A midrange drum mode carries the impact on small phone speakers.
  playTone(278, 240 + 80 * beat, "sine", 0.045 * beat, 168);
  if (beat === 3) {
    playTone(150, 810, "sine", 0.23, 51);
    playTone(960, 125, "triangle", 0.14, 170);
  }
}

function playJumpSound(doubleJump) {
  if (doubleJump) {
    playTone(430, 120, "triangle", 0.09, 700);
  } else {
    playTone(300, 130, "triangle", 0.08, 470);
  }
}

function playShieldPickupSound() {
  playTone(520, 90, "sine", 0.06, 700);
  setTimeout(() => playTone(760, 120, "sine", 0.07, 940), 45);
}

function playShieldBreakSound() {
  playTone(280, 120, "square", 0.06, 220);
  setTimeout(() => playTone(190, 140, "triangle", 0.06, 140), 35);
}

function playGameOverSound() {
  playTone(260, 180, "sawtooth", 0.07, 180);
  setTimeout(() => playTone(180, 240, "sawtooth", 0.07, 90), 85);
}

function playCoinSound() {
  const pitch = 620 + (state.combo % 10) * 45;
  playTone(pitch, 100, "sine", 0.064, pitch * 1.35);
  if (state.combo % 10 === 0) playTone(420, 285, "triangle", 0.07, 1600);
}

function playCannonWarningSound() {
  try {
    alarmAudio.currentTime = 0;
    alarmAudio.play().catch(() => {});
  } catch (e) {
    console.warn("炮弹预警音播放失败:", e);
  }
}

function playDreamAudio() {
  try {
    dreamAudio.currentTime = 0;
    dreamAudio.play().catch(() => {});
  } catch (e) {
    console.warn("秘境音效播放失败:", e);
  }
}
