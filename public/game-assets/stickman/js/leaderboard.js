const leaderboardStatusEl = document.getElementById("leaderboardStatus");
const playerNameEl = document.getElementById("playerName");
const settlementOverlayEl = document.getElementById("settlementOverlay");
const settlementScoreEl = document.getElementById("settlementScore");
const settlementMessageEl = document.getElementById("settlementMessage");
const settlementFormEl = document.getElementById("settlementForm");
const settlementNameInputEl = document.getElementById("settlementNameInput");
const settlementSubmitButtonEl = document.getElementById("settlementSubmitButton");
const settlementRestartButtonEl = document.getElementById("settlementRestartButton");
const leaderboardNameKey = "stickman_runner_player_name_v1";
const leaderboardApi = "/api/stickman-leaderboard";

let runVersion = 0;
let online = false;
const localBoardKey = "stickman_local_top10_v1";
function localScores() {
  try {
    const entries = JSON.parse(localStorage.getItem(localBoardKey) || "[]");
    return Array.isArray(entries) ? entries.filter(e => Number.isFinite(e?.score)) : [];
  } catch {
    return [];
  }
}
let leaderboardSubmittedForRun = false;
let leaderboardEntries = [];
let pendingSettlementScore = 0;

function sanitizePlayerName(name) {
  const cleaned = String(name || "")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 16);
  return cleaned || "路过的玩家";
}

function getPlayerName() {
  const storedName = readPreference(leaderboardNameKey) || "";
  const name = sanitizePlayerName(settlementNameInputEl?.value || playerNameEl?.value || storedName);
  if (playerNameEl) {
    playerNameEl.value = name;
  }
  if (settlementNameInputEl) {
    settlementNameInputEl.value = name;
  }
  savePreference(leaderboardNameKey, name);
  return name;
}

function setLeaderboardStatus(text) {
  if (leaderboardStatusEl) {
    leaderboardStatusEl.textContent = text || "";
  }
}

let weeklyEntries = [];
let boardWeek = 0;
let pendingRequest = 0;

function weekStart() {
  const offset = 8 * 3600000;
  const day = new Date(Date.now() + offset);
  return day.setUTCHours(0, 0, 0, 0) - ((day.getUTCDay() + 6) % 7) * 86400000 - offset;
}

function publishBoards() {
  if (boardWeek) window.parent?.postMessage({
    type: "stickman:leaderboard", entries: leaderboardEntries, weekly: weeklyEntries, local: !online
  }, window.location.origin);
}

window.addEventListener("message", event => {
  if (event.source === window.parent && event.origin === window.location.origin &&
      event.data?.type === "stickman:request-boards") publishBoards();
});

function renderLeaderboard({ entries, weekly }) {
  if (!Array.isArray(entries) || !Array.isArray(weekly)) throw new Error("Invalid leaderboard");
  boardWeek = weekStart();
  leaderboardEntries = entries.slice(0, 10);
  weeklyEntries = weekly.slice(0, 10);
  state.leaderboardTopScore = Number(leaderboardEntries[0]?.score || 0);
  if (typeof updateScore === "function") updateScore();
  publishBoards();
}

function localBoards(scores) {
  const sorted = scores.sort((a, b) => b.score - a.score);
  const monday = weekStart();
  return {
    entries: sorted.slice(0, 10),
    weekly: sorted.filter(e => Date.parse(e.created_at) >= monday).slice(0, 10)
  };
}

function rankText(rankOf) {
  const week = rankOf(weeklyEntries);
  const total = rankOf(leaderboardEntries);
  return [week && week <= 10 ? `周榜第 ${week} 名` : "",
    total && total <= 10 ? `总榜第 ${total} 名` : ""].filter(Boolean).join(" · ");
}

function getRankForScore(score, entries = leaderboardEntries) {
  const finalScore = Math.floor(Number(score || 0));
  return (entries || []).filter((entry) => Number(entry.score || 0) >= finalScore).length + 1;
}

function setSettlementVisible(visible) {
  state.settlementVisible = visible;
  if (!settlementOverlayEl) {
    return;
  }
  settlementOverlayEl.classList.toggle("is-active", visible);
  settlementOverlayEl.setAttribute("aria-hidden", visible ? "false" : "true");
}

function setSettlementMessage(text) {
  if (settlementMessageEl) {
    settlementMessageEl.textContent = text || "";
  }
}

function setSettlementFormVisible(visible) {
  settlementFormEl?.classList.toggle("is-active", visible);
}

function showSettlement(score) {
  const finalScore = Math.floor(Number(score || 0));
  pendingSettlementScore = finalScore;
  if (settlementScoreEl) {
    settlementScoreEl.textContent = `您的得分为 ${finalScore.toLocaleString()}`;
  }

  document.getElementById("runStats").textContent =
    `${getCurrentCharacterConfig().name}   ·   ${Math.floor(state.distance)} m   ·   金币 ${state.collected}   ·   最高连收 ${state.bestCombo}   ·   本机最佳 ${state.highScore}\n连收奖励 +${state.comboBonus}   ·   惊险！${state.perfectCount} 次 +${state.perfectBonus}   ·   逃脱 ${state.bossEscapes} 次`;
  if (boardWeek !== weekStart()) {
    weeklyEntries = [];
    if (boardWeek) loadLeaderboard();
  }
  const ranks = rankText(entries => getRankForScore(finalScore, entries));
  const board = online ? "在线榜" : "本机榜";
  settlementSubmitButtonEl.textContent = online ? "提交成绩" : "保存到本机";
  if (finalScore === 0) {
    setSettlementMessage("跃过第一个路锥试试！");
    setSettlementFormVisible(false);
  } else if (ranks) {
    setSettlementMessage(`${board}预计 · ${ranks}`);
    setSettlementFormVisible(true);
    if (settlementNameInputEl) {
      settlementNameInputEl.value = sanitizePlayerName(readPreference(leaderboardNameKey) || "");
    }
  } else {
    const diff = Math.max(1, weeklyEntries[9].score - finalScore + 1);
    setSettlementMessage(`距离${board}周榜第 10 名还差 ${diff.toLocaleString()} 分。`);
    setSettlementFormVisible(false);
  }
  setSettlementVisible(true);
}

function hideSettlement() {
  setSettlementVisible(false);
  pendingSettlementScore = 0;
  if (settlementSubmitButtonEl) {
    settlementSubmitButtonEl.disabled = false;
  }
  setSettlementFormVisible(false);
}

async function loadLeaderboard() {
  const request = ++pendingRequest;
  try {
    const response = await fetch(leaderboardApi, { headers: { accept: "application/json" } });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    if (request !== pendingRequest) return;
    online = true;
    renderLeaderboard(data);
    setLeaderboardStatus("");
  } catch (_error) {
    if (request !== pendingRequest) return;
    online = false;
    renderLeaderboard(localBoards(localScores()));
    setLeaderboardStatus("排行榜服务暂不可用，分数会先保存在本机。");
  }
}

async function submitLeaderboardScore(score) {
  if (state.developerRun || state.tutorial) return null;
  const finalScore = Math.floor(Number(score || 0));
  if (finalScore <= 0) {
    return null;
  }
  const version = runVersion;
  setLeaderboardStatus("正在提交分数...");
  if (settlementSubmitButtonEl) {
    settlementSubmitButtonEl.disabled = true;
  }
  try {
    const name = getPlayerName();
    const character = state.characterId;
    if (!online) {
      const entry = { name, score: finalScore, character, created_at: new Date().toISOString() };
      const boards = localBoards([...localScores(), entry]);
      localStorage.setItem(localBoardKey, JSON.stringify([...new Set([...boards.entries, ...boards.weekly])]));
      renderLeaderboard(boards);
      const ranks = rankText(entries => entries.indexOf(entry) + 1);
      setSettlementMessage(ranks ? `${name}，本机榜 · ${ranks}` : "成绩未进入本机前十。");
      setSettlementFormVisible(false);
      return boards.entries;
    }
    const response = await fetch(leaderboardApi, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        name, character,
        score: finalScore,
      }),
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    pendingRequest++;
    const entries = data.entries || [];
    online = true;
    renderLeaderboard(data);
    if (version !== runVersion) return entries;
    setLeaderboardStatus("分数已提交。");
    const ranks = rankText(list => list.findIndex(e => e.id === data.submittedId) + 1);
    setSettlementMessage(ranks ? `${name}，${ranks}！` : "成绩已提交，暂未进入前十。");
    setSettlementFormVisible(false);
    return entries;
  } catch (_error) {
    if (version !== runVersion) return null;
    setLeaderboardStatus("提交失败：排行榜服务暂未配置或不可用。");
    setSettlementMessage(online ? "提交失败，请稍后再试。" : "浏览器无法保存本机榜。");
    return null;
  } finally {
    if (version === runVersion && settlementSubmitButtonEl) {
      settlementSubmitButtonEl.disabled = false;
    }
  }
}

function leaderboardResetRun() {
  runVersion++;
  leaderboardSubmittedForRun = false;
  hideSettlement();
}

function leaderboardTrackGameOver() {
  if (state.developerRun || state.tutorial) return;
  if (!state.started || state.running || state.deathReviewActive || leaderboardSubmittedForRun || state.scoreSubmitted) {
    return;
  }
  leaderboardSubmittedForRun = true;
  state.scoreSubmitted = true;
  showSettlement(state.score);
}

if (playerNameEl) {
  playerNameEl.value = sanitizePlayerName(readPreference(leaderboardNameKey) || "");
  playerNameEl.addEventListener("change", () => {
    savePreference(leaderboardNameKey, sanitizePlayerName(playerNameEl.value));
  });
}

if (settlementNameInputEl) {
  settlementNameInputEl.value = sanitizePlayerName(readPreference(leaderboardNameKey) || "");
  settlementNameInputEl.addEventListener("input", () => {
    savePreference(leaderboardNameKey, sanitizePlayerName(settlementNameInputEl.value));
  });
}

settlementFormEl?.addEventListener("submit", (event) => {
  event.preventDefault();
  if (settlementSubmitButtonEl.disabled || pendingSettlementScore <= 0) {
    return;
  }
  submitLeaderboardScore(pendingSettlementScore);
});

settlementRestartButtonEl?.addEventListener("click", () => {
  hideSettlement();
  if (typeof updateCharacterSelectState === "function") {
    updateCharacterSelectState();
  }
});

settlementOverlayEl?.addEventListener("pointerdown", (event) => {
  event.stopPropagation();
});

function refreshWeek() {
  if (!document.hidden && boardWeek && boardWeek !== weekStart()) loadLeaderboard();
}
document.addEventListener("visibilitychange", refreshWeek);
window.setInterval(refreshWeek, 60000);
loadLeaderboard();
