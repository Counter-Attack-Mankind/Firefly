function getCurrentSceneTheme() {
  return sceneThemes[state.sceneIndex] || sceneThemes[0];
}

function drawGround(theme = getCurrentSceneTheme()) {
  const topY = groundY + 1;
  const groundH = canvas.height - groundY;
  const groundStyle = getSceneGroundStyle(theme.id);

  const visibleCliffs = cliffs
    .filter((c) => c.x + c.w > 0 && c.x < canvas.width)
    .slice()
    .sort((a, b) => a.x - b.x);

  const drawSolidGroundSegments = (drawSegment) => {
    let cursor = 0;
    for (const c of visibleCliffs) {
      const gapStart = Math.max(0, c.x);
      const gapEnd = Math.min(canvas.width, c.x + c.w);
      if (gapEnd <= cursor) continue;

      if (gapStart > cursor) {
        drawSegment(cursor, gapStart - cursor);
      }

      cursor = Math.max(cursor, gapEnd);
    }
    if (cursor < canvas.width) {
      drawSegment(cursor, canvas.width - cursor);
    }
  };

  // 只在“有地面”的区域画地面；缺口保持天空，从而形成悬崖。
  const groundGrad = ctx.createLinearGradient(0, topY, 0, canvas.height);
  groundStyle.baseStops.forEach(([offset, color]) => groundGrad.addColorStop(offset, color));
  ctx.fillStyle = groundGrad;
  drawSolidGroundSegments((x, w) => ctx.fillRect(x, topY, w, groundH));

  ctx.fillStyle = groundStyle.topLine;
  drawSolidGroundSegments((x, w) => ctx.fillRect(x, topY, w, 4));
  ctx.fillStyle = groundStyle.shadowLine;
  drawSolidGroundSegments((x, w) => ctx.fillRect(x, topY + 4, w, 2));


  // 地面纹理只在实地上画，保持低对比，避免奔跑时视觉疲劳。
  if (theme.id === "city") {
    drawSolidGroundSegments((x, w) => {
      ctx.fillStyle = "rgba(15, 23, 42, 0.16)";
      ctx.fillRect(x, groundY + 21, w, 2);
      ctx.fillStyle = "rgba(226, 232, 240, 0.16)";
      for (let px = Math.floor((x + state.scroll) / 92) * 92 - state.scroll; px < x + w; px += 92) {
        const tileX = Math.max(x, px + 18);
        const tileW = Math.min(48, x + w - tileX);
        if (tileW > 8) ctx.fillRect(tileX, groundY + 38, tileW, 3);
      }
    });
  } else if (theme.id === "desert") {
    drawSolidGroundSegments((x, w) => {
      ctx.strokeStyle = "rgba(96, 60, 28, 0.18)";
      ctx.lineWidth = 2;
      for (let y = groundY + 16; y < canvas.height; y += 18) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + w * 0.5, y + Math.sin((x + y) * 0.01) * 4, x + w, y);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(255, 241, 190, 0.1)";
      ctx.fillRect(x, groundY + 8, w, 6);
    });
  } else if (theme.id === "maze") {
    drawSolidGroundSegments((x, w) => {
      ctx.strokeStyle = "rgba(253, 224, 171, 0.18)";
      ctx.lineWidth = 2;
      for (let y = groundY + 14; y < canvas.height; y += 24) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + w, y);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(69, 26, 3, 0.18)";
      for (let px = Math.floor((x + state.scroll) / 96) * 96 - state.scroll; px < x + w; px += 96) {
        const jointX = px + 46;
        if (jointX > x && jointX < x + w) {
          ctx.beginPath();
          ctx.moveTo(jointX, groundY + 14);
          ctx.lineTo(jointX, canvas.height - 6);
          ctx.stroke();
        }
      }
    });
  } else {
    drawSolidGroundSegments((x, w) => {
      ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
      ctx.fillRect(x, groundY + 12, w, 3);
      ctx.fillStyle = "rgba(76, 29, 149, 0.18)";
      ctx.fillRect(x, groundY + 34, w, 2);
    });
  }
}

function getSceneGroundStyle(sceneId) {
  if (sceneId === "city") {
    return {
      baseStops: [
        [0, "#243357"],
        [0.42, "#172345"],
        [1, "#0b1228"]
      ],
      topLine: "#86ffe0",
      shadowLine: "rgba(15, 23, 42, 0.36)"
    };
  }
  if (sceneId === "desert") {
    return {
      baseStops: [
        [0, "#c8944e"],
        [0.5, "#a87335"],
        [1, "#765028"]
      ],
      topLine: "rgba(255, 226, 151, 0.52)",
      shadowLine: "rgba(92, 55, 25, 0.24)"
    };
  }
  if (sceneId === "maze") {
    return {
      baseStops: [
        [0, "#806349"],
        [0.48, "#624736"],
        [1, "#3f2d28"]
      ],
      topLine: "rgba(253, 224, 171, 0.44)",
      shadowLine: "rgba(69, 26, 3, 0.28)"
    };
  }
  return {
    baseStops: [
      [0, "#8b6cc8"],
      [0.55, "#6651a4"],
      [1, "#3c3270"]
    ],
    topLine: "rgba(233, 213, 255, 0.46)",
    shadowLine: "rgba(49, 46, 129, 0.24)"
  };
}

function drawLjwDashPlayer() {
  const now = state.elapsed;
  const hover = Math.sin(now * 0.01) * 4;
  const x = player.x;
  const y = player.y + hover;

  ctx.save();
  ctx.translate(x, y);

  const trailGrad = ctx.createLinearGradient(-150, 0, 20, 0);
  trailGrad.addColorStop(0, "rgba(56, 189, 248, 0)");
  trailGrad.addColorStop(0.45, "rgba(56, 189, 248, 0.24)");
  trailGrad.addColorStop(1, "rgba(250, 204, 21, 0.46)");
  ctx.fillStyle = trailGrad;
  ctx.beginPath();
  ctx.moveTo(-150, 4);
  ctx.quadraticCurveTo(-72, -34, 24, -20);
  ctx.lineTo(18, 26);
  ctx.quadraticCurveTo(-72, 40, -150, 4);
  ctx.fill();

  // Floating pet follows behind LJW until the dash ends.
  ctx.save();
  const petBob = Math.sin(now * 0.012 + 1.4) * 9;
  const petSize = 54;
  ctx.translate(-112, 18 + petBob);
  ctx.rotate(Math.sin(now * 0.006) * 0.12);
  ctx.globalAlpha = 0.92;
  if (ljwDashPetImage.complete && ljwDashPetImage.naturalWidth > 0) {
    ctx.drawImage(ljwDashPetImage, -petSize / 2, -petSize / 2, petSize, petSize);
  } else {
    ctx.fillStyle = "rgba(248, 250, 252, 0.9)";
    ctx.beginPath();
    ctx.arc(0, 0, petSize / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  drawFlightPose(ctx, now);
  ctx.restore();
}

function drawCsyForceField() {
  if (state.characterId !== "csy" || !state.secretReady) {
    return;
  }
  const now = state.elapsed;
  const hb = playerHitbox();
  const cx = hb.x + hb.w * 0.5;
  const baseY = hb.y + hb.h * 0.92;
  const coreY = hb.y + hb.h * 0.48;
  const pulse = 1 + Math.sin(now * 0.008) * 0.08;
  ctx.save();
  ctx.translate(-player.x, -player.y - 1);
  ctx.globalCompositeOperation = "screen";
  const grad = ctx.createRadialGradient(cx, coreY, 8, cx, coreY, 78 * pulse);
  grad.addColorStop(0, "rgba(255, 244, 214, 0.18)");
  grad.addColorStop(0.32, "rgba(248, 113, 113, 0.18)");
  grad.addColorStop(0.72, "rgba(220, 38, 38, 0.1)");
  grad.addColorStop(1, "rgba(127, 29, 29, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(cx, coreY, 54 * pulse, 82 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 12; i += 1) {
    const t = i / 11;
    const side = i % 2 === 0 ? -1 : 1;
    const seed = i * 1.73;
    const wave = Math.sin(now * 0.012 + seed);
    const rootX = cx + (t - 0.5) * 46;
    const flameH = (58 + (i % 4) * 11 + wave * 10) * pulse;
    const flameW = 13 + (i % 3) * 4;
    const tipX = rootX + side * (18 + Math.abs(wave) * 14);
    const tipY = baseY - flameH;
    const innerAlpha = 0.34 + Math.max(0, wave) * 0.18;
    const outerAlpha = 0.2 + Math.max(0, -wave) * 0.12;

    ctx.fillStyle = `rgba(220, 38, 38, ${outerAlpha})`;
    ctx.beginPath();
    ctx.moveTo(rootX - flameW, baseY);
    ctx.quadraticCurveTo(rootX - flameW * 2.1, baseY - flameH * 0.42, tipX, tipY);
    ctx.quadraticCurveTo(rootX + flameW * 2.1, baseY - flameH * 0.46, rootX + flameW, baseY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = `rgba(248, 113, 113, ${innerAlpha})`;
    ctx.beginPath();
    ctx.moveTo(rootX - flameW * 0.42, baseY - 4);
    ctx.quadraticCurveTo(rootX - flameW, baseY - flameH * 0.34, tipX, tipY + flameH * 0.2);
    ctx.quadraticCurveTo(rootX + flameW, baseY - flameH * 0.36, rootX + flameW * 0.42, baseY - 4);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = `rgba(255, 180, 120, ${0.18 + 0.08 * Math.sin(now * 0.015)})`;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (let i = 0; i < 5; i += 1) {
    const offset = (i - 2) * 16;
    ctx.beginPath();
    ctx.moveTo(cx + offset, baseY - 6);
    ctx.quadraticCurveTo(
      cx + offset * 0.7 + Math.sin(now * 0.01 + i) * 16,
      coreY + 8,
      cx + offset * 0.35,
      hb.y + 10 + Math.cos(now * 0.009 + i) * 8
    );
    ctx.stroke();
  }
  ctx.restore();
}

function drawPdhGuard(alpha) {
  const pulse = Math.sin(state.elapsed * 0.008);
  const low = player.slideBlend > 0.45;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (pdhSkillImage.naturalWidth) {
    ctx.save();
    ctx.globalAlpha *= 0.68;
    ctx.translate(low ? -85 : -48, low ? -50 : -80);
    const scale = (low ? 0.71 : 1) * (1 + 0.03 * pulse);
    ctx.scale(scale, scale);
    ctx.shadowColor = "#ffe785";
    ctx.shadowBlur = 13;
    ctx.drawImage(pdhSkillImage, -52, -72, 104, 144);
    ctx.restore();
  }
  ctx.translate(low ? 51 : 41, low ? -32 : -63);
  ctx.scale(1, low ? 0.52 : 1);
  ctx.shadowBlur = 8 + pulse * 3;
  ctx.shadowColor = "#ffb722";
  paintShape(ctx, "M-14 -54 L10 -34 V23 L-16 53 L-1 20 V-29Z", "#ffab394f", "#ffe474", 2.4);
  paintLine(ctx, "#fffcd7", 2.7, 4, -20, 4, 13);
  ctx.restore();
}

function drawPlayer() {
  if (hasLjwDash()) {
    drawLjwDashPlayer();
    return;
  }
  if (hasReviveInvincible() && Math.sin(state.elapsed * 0.03) < 0) {
    return;
  }
  const tuck = player.onGround ? 0 : Math.min(1, Math.max(0, (200 - player.y) / 68));
  ctx.save();
  ctx.translate(player.x, player.y + 1);
  drawCsyForceField();
  const headSize = player.headSize;
  const shield = hasShield();
  const guard = shield && state.shieldVisual === "pdh";
  const warningAlpha = state.shieldUntil - state.elapsed <= powerupWarningMs
    ? (Math.sin(state.elapsed * 0.022) > 0 ? 0.95 : 0.2) : 0.9;
  if (guard) drawPdhGuard(warningAlpha);
  drawRunner(ctx, player.runCycle, !player.onGround, player.slideBlend > 0.45, player.landRecover, tuck);

  if (shield && !guard) {
    const pulse = 0.8 + Math.sin(state.elapsed * 0.015) * 0.18;
    ctx.strokeStyle = `rgba(0, 180, 255, ${warningAlpha})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, headSize * (0.62 + pulse * 0.09), 0, Math.PI * 2);
    ctx.stroke();
  }

  if (state.wdFanActive) {
    const now = state.elapsed;
    const angle = now * 0.0055;
    const orbitX = -headSize * 1.15 + Math.cos(angle) * headSize * 0.42;
    const orbitY = -headSize * 0.88 + Math.sin(angle * 1.25) * headSize * 0.34;
    const fanSize = headSize * 1.18;
    ctx.save();
    ctx.translate(orbitX, orbitY);
    ctx.rotate(angle + Math.PI * 0.2);
    ctx.globalAlpha = 0.92;
    if (wdSkillImage.complete && wdSkillImage.naturalWidth > 0) {
      ctx.drawImage(wdSkillImage, -fanSize / 2, -fanSize / 2, fanSize, fanSize);
    } else {
      ctx.fillStyle = "rgba(248, 250, 252, 0.9)";
      ctx.strokeStyle = "rgba(245, 158, 11, 0.95)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-fanSize * 0.38, fanSize * 0.28);
      ctx.quadraticCurveTo(0, -fanSize * 0.45, fanSize * 0.42, fanSize * 0.2);
      ctx.lineTo(-fanSize * 0.38, fanSize * 0.28);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}




function drawSandstormOverlay() {
  const now = state.elapsed;
  const warningActive = now < state.sandstormWarningUntil;
  const stormActive = now < state.sandstormUntil;
  if (!warningActive && !stormActive) {
    return;
  }
  ctx.save();
  if (stormActive) {
    const hb = playerHitbox();
    const cx = hb.x + hb.w * 0.5 + 150;
    const cy = hb.y + hb.h * 0.48;
    const mask = ctx.createRadialGradient(cx, cy, 100, cx, cy, 600);
    mask.addColorStop(0, "rgba(0, 0, 0, 0)");
    mask.addColorStop(1, "rgba(0, 0, 0, 1)");
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  if (warningActive) {
    const alpha = Math.sin(now * 0.018) > 0 ? 0.98 : 0.28;
    ctx.fillStyle = `rgba(220, 38, 38, ${alpha})`;
    ctx.font = "bold 34px Microsoft YaHei, Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("沙尘暴出现！！", canvas.width / 2, 76);
  }
  ctx.restore();
}

function roundRect(x, y, w, h, r) {
  const radius = Math.min(r, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawObstacles() {
  for (const obstacle of obstacles) {
    if (obstacle.challenge) drawChallenge(obstacle);
    else courseArt.obstacle(obstacle);
  }
}

function drawPowerups() {
  powerups.forEach((p) => {
    ctx.fillStyle = "rgba(45, 165, 255, 0.18)";
    ctx.beginPath();
    ctx.arc(p.x + p.w / 2, p.y + p.h / 2, p.w * 0.95, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#1b86d6";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x + p.w / 2, p.y + p.h / 2, p.w * 0.42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p.x + p.w / 2, p.y + 4);
    ctx.lineTo(p.x + p.w / 2, p.y + p.h - 4);
    ctx.moveTo(p.x + 4, p.y + p.h / 2);
    ctx.lineTo(p.x + p.w - 4, p.y + p.h / 2);
    ctx.stroke();
  });
}

function drawCoins() {
  const activeCoinImage = hasDoubleScore() && state.characterId === "js" ? plusCoinImage : coinImage;
  coins.forEach((c) => {
    ctx.save();
    if (c.x > canvas.width + 20) { ctx.restore(); return; }
    ctx.translate(c.x, c.y);
    ctx.scale(0.78 + 0.22 * Math.cos(state.elapsed * 0.009 + c.x * 0.01), 1);
    ctx.shadowBlur = 9;
    ctx.shadowColor = "#ffb731";
    const size = c.r * 2.35;
    if (activeCoinImage.complete && activeCoinImage.naturalWidth > 0) {
      ctx.drawImage(activeCoinImage, -size / 2, -size / 2, size, size);
    } else {
      ctx.fillStyle = "#f6c632";
      ctx.beginPath();
      ctx.arc(0, 0, c.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#b47e05";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, c.r - 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  });
}

const dashMagnet = new Image();
dashMagnet.src = "character_move/pet.webp";

function drawMagnetField() {
  if (!hasLjwDash()) return;
  const target = magnetMouth();
  ctx.save();
  ctx.lineCap = "round";
  for (const coin of coins) {
    const tail = coin.trail;
    if (!tail?.length) continue;
    const gradient = ctx.createLinearGradient(tail[0].x, tail[0].y, coin.x, coin.y);
    gradient.addColorStop(0, "#ffd74d00");
    gradient.addColorStop(0.65, "#ffac2eaa");
    gradient.addColorStop(1, "#fffcd2");
    ctx.strokeStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(tail[0].x, tail[0].y);
    for (const p of tail) ctx.lineTo(p.x, p.y);
    ctx.lineTo(coin.x, coin.y);
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#fff5a1";
    for (let j = 1; j < tail.length; j += 3) ctx.fillRect(tail[j].x, tail[j].y - 5, 3, 3);
  }
  ctx.translate(target.x, target.y);
  for (const side of [-1, 1]) {
    ctx.strokeStyle = side < 0 ? "#69efff" : "#ff7465";
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      const t = (state.elapsed / 460 + i / 3) % 1;
      ctx.globalAlpha = t;
      const x = 62 * (1 - t);
      ctx.beginPath();
      ctx.moveTo(x + 10, side * (11 + x * 0.32));
      ctx.lineTo(x, side * (8 + x * 0.3));
      ctx.lineTo(x + 7, side * (5 + x * 0.28));
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  ctx.rotate(Math.PI / 2 + Math.sin(state.elapsed / 110) * 0.08);
  if (dashMagnet.naturalWidth) ctx.drawImage(dashMagnet, -24, -14, 48, 48);
  ctx.restore();
}

function drawCannonWarning(y) {
  ctx.save();
  const blink = Math.sin(state.elapsed * 0.02) > 0;
  ctx.fillStyle = blink ? "#ff152288" : "#ff152235";
  ctx.fillRect(0, y - 1.5, canvas.width, 3);
  ctx.restore();
}

// Only paired rockets carry a sustained, damaging exhaust jet.
function drawRocket(x, y, pitch = 0, jet = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(pitch);
  const plume = (jet ? 55 + jet : 76) + 9 * Math.sin(state.elapsed / 24);
  const glow = ctx.createLinearGradient(26, 0, plume, 0);
  glow.addColorStop(0, "#fffbd4");
  glow.addColorStop(0.38, "#ffb728");
  glow.addColorStop(1, "#ff420000");
  ctx.shadowColor = "#ff6414";
  ctx.shadowBlur = 9;
  if (jet) {
    const heat = ctx.createLinearGradient(0, -13, 0, 13);
    ["#ff280000", "#ff490e", "#ffdc4f", "#fffbd4", "#ffdc4f", "#ff490e", "#ff280000"]
      .forEach((color, i) => heat.addColorStop(i / 6, color));
    ctx.fillStyle = heat;
    ctx.beginPath();
    ctx.moveTo(26, -12);
    ctx.lineTo(jet + 12, -11);
    ctx.lineTo(jet + 41, -6);
    ctx.lineTo(jet + 24, -3);
    ctx.lineTo(plume, 0);
    ctx.lineTo(jet + 25, 4);
    ctx.lineTo(jet + 37, 8);
    ctx.lineTo(jet + 13, 11);
    ctx.lineTo(26, 12);
    ctx.fill();
    ctx.fillStyle = "#ffad32";
    for (let i = 0; i < 9; i++) {
      const dx = (i * 43 + state.elapsed * 0.7) % jet;
      ctx.fillRect(30 + dx, (i % 2 ? 1 : -1) * (8 + i % 6), 8, 2);
    }
  }
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.moveTo(23, -7);
  ctx.lineTo(plume, 0);
  ctx.lineTo(23, 7);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#241934";
  ctx.lineWidth = 2;
  ctx.fillStyle = "#e53832";
  ctx.beginPath();
  ctx.moveTo(7, 0);
  ctx.lineTo(23, -15);
  ctx.lineTo(30, -15);
  ctx.lineTo(27, 0);
  ctx.lineTo(30, 15);
  ctx.lineTo(23, 15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  const shell = ctx.createLinearGradient(0, -10, 0, 10);
  shell.addColorStop(0, "#7186a7");
  shell.addColorStop(0.25, "#ffffff");
  shell.addColorStop(0.65, "#9ab2c5");
  shell.addColorStop(1, "#343f60");
  ctx.fillStyle = shell;
  ctx.beginPath();
  ctx.roundRect(-19, -10, 45, 20, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fe493f";
  ctx.beginPath();
  ctx.moveTo(-12, -10);
  ctx.quadraticCurveTo(-25, -10, -33, 0);
  ctx.quadraticCurveTo(-25, 10, -12, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffe480";
  ctx.fillRect(-21, -6, 6, 2);
  ctx.fillStyle = "#273451";
  ctx.fillRect(15, -10, 5, 20);
  ctx.fillRect(-6, -10, 3, 20);
  ctx.restore();
}

function drawCannonballs() {
  for (const c of cannonballs) {
    if (c.warning) drawCannonWarning(c.y);
    else drawRocket(c.x, c.y);
  }
}

function drawDangerVignette() {
  let dangerAlpha = 0;

  // 只要有处于预警阶段的炮弹，就触发边缘红光
  for (const c of cannonballs) {
    if (!c.warning) continue;

    const elapsed = state.elapsed - c.spawnTime;
    const t = Math.min(1, elapsed / 1000); // 1秒预警进度

    // 越接近发射，闪得越快、越亮
    const blinkSpeed = 0.02 + t * 0.08;
    const blink = 0.45 + 0.55 * Math.abs(Math.sin(state.elapsed * blinkSpeed));
    const alpha = (0.06 + t * 0.22) * blink;

    if (alpha > dangerAlpha) dangerAlpha = alpha;
  }

  if (dangerAlpha <= 0.001) return;

  const w = canvas.width;
  const h = canvas.height;
  const edge = 90;

  // 上边
  let grad = ctx.createLinearGradient(0, 0, 0, edge);
  grad.addColorStop(0, `rgba(255,0,0,${dangerAlpha})`);
  grad.addColorStop(1, "rgba(255,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, edge);

  // 下边
  grad = ctx.createLinearGradient(0, h, 0, h - edge);
  grad.addColorStop(0, `rgba(255,0,0,${dangerAlpha})`);
  grad.addColorStop(1, "rgba(255,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, h - edge, w, edge);

  // 左边
  grad = ctx.createLinearGradient(0, 0, edge, 0);
  grad.addColorStop(0, `rgba(255,0,0,${dangerAlpha})`);
  grad.addColorStop(1, "rgba(255,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, edge, h);

  // 右边
  grad = ctx.createLinearGradient(w, 0, w - edge, 0);
  grad.addColorStop(0, `rgba(255,0,0,${dangerAlpha})`);
  grad.addColorStop(1, "rgba(255,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(w - edge, 0, edge, h);
}

function drawGameOver() {
  if (!state.started || state.running) {
    return;
  }
  ctx.fillStyle = state.deathReviewActive ? "rgba(15, 23, 42, 0.22)" : "rgba(0, 0, 0, 0.5)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#fff";
  ctx.font = state.deathReviewActive ? "bold 34px Microsoft YaHei" : "bold 54px Microsoft YaHei";
  ctx.textAlign = "center";
  if (state.deathReviewActive) {
    ctx.fillText("本局结束 · " + Math.floor(state.score) + " 分", canvas.width / 2, 54);
    ctx.font = "18px Microsoft YaHei";
    ctx.fillText("跑过 " + Math.floor(state.distance) + " 米    /    收集 " + state.collected + " 枚金币", canvas.width / 2, 86);
    const ready = performance.now() >= state.deathReviewReadyAt;
    const message = state.developerRun ? "R 重测  ·  点击画面选择测试场景" : "R 重开  ·  点击画面或按其他键查看战报";
    ctx.fillText(ready ? message : " ", canvas.width / 2, 118);
    return;
  }
  ctx.fillText("游戏结束", canvas.width / 2, canvas.height / 2 - 15);
  ctx.font = "26px Microsoft YaHei";
  ctx.fillText("按 R 重新开始", canvas.width / 2, canvas.height / 2 + 38);
}

function drawDebugDistances() {
  if (!state.debugDistances) {
    return;
  }

  const attack = state.boss?.attack;
  const hazards = [
    ...bossHitboxes(attack),
    ...cannonballs.filter(c => !c.warning).map(cannonHitbox),
    ...obstacles
      .filter((o) => o.type !== "sandstorm")
      .flatMap(o => o.challenge ? challengeBoxes(o) : [getObstacleCollisionBox(o)]),
    ...cliffs.map((c) => ({
      type: "cliff",
      x: c.x,
      y: groundY + 1,
      w: c.w,
      h: canvas.height - groundY - 1
    }))
  ]
    .filter((item) => item.x + item.w > -80 && item.x < canvas.width + 320)
    .sort((a, b) => a.x - b.x);

  ctx.save();
  ctx.font = "bold 13px Microsoft YaHei, Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 2;

  const hb = playerHitbox();
  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = "rgba(34, 197, 94, 0.95)";
  ctx.strokeRect(hb.x, hb.y, hb.w, hb.h);
  ctx.setLineDash([]);
  const playerLabel = "玩家碰撞体积";
  const playerLabelWidth = ctx.measureText(playerLabel).width;
  const playerLabelX = hb.x + hb.w * 0.5;
  const playerLabelY = Math.max(18, hb.y - 13);
  ctx.fillStyle = "rgba(22, 101, 52, 0.86)";
  roundRect(playerLabelX - playerLabelWidth / 2 - 6, playerLabelY - 10, playerLabelWidth + 12, 20, 5);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.fillText(playerLabel, playerLabelX, playerLabelY);

  if (hazards.length === 0) {
    ctx.restore();
    return;
  }

  for (const item of hazards) {
    ctx.strokeStyle = item.type === "cliff" ? "rgba(249, 115, 22, 0.92)" : "rgba(239, 68, 68, 0.92)";
    ctx.setLineDash(item.type === "cliff" ? [6, 5] : []);
    ctx.strokeRect(item.x, item.y, item.w, item.h);
  }

  ctx.setLineDash([]);
  for (let i = 0; i < hazards.length - 1; i += 1) {
    const current = hazards[i];
    const next = hazards[i + 1];
    const fromX = current.x + current.w;
    const toX = next.x;
    const distance = Math.round(toX - fromX);
    const midX = (fromX + toX) * 0.5;
    const label = `${distance}px`;
    const y = Math.max(42, Math.min(groundY - 24, Math.min(current.y, next.y) - 18));

    ctx.strokeStyle = distance < 0 ? "rgba(220, 38, 38, 0.95)" : "rgba(245, 158, 11, 0.95)";
    ctx.fillStyle = ctx.strokeStyle;
    ctx.beginPath();
    ctx.moveTo(fromX, y);
    ctx.lineTo(toX, y);
    ctx.moveTo(fromX, y - 6);
    ctx.lineTo(fromX, y + 6);
    ctx.moveTo(toX, y - 6);
    ctx.lineTo(toX, y + 6);
    ctx.stroke();

    const textWidth = ctx.measureText(label).width;
    ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
    roundRect(midX - textWidth / 2 - 6, y - 11, textWidth + 12, 22, 5);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillText(label, midX, y);
  }

  ctx.restore();
}

function draw() {
  const fade = drawPanorama(state.scroll);
  ctx.save();
  drawGround();
  if (fade) {
    ctx.save();
    ctx.globalAlpha = fade.blend;
    drawGround(sceneThemes.find(theme => theme.id === fade.next));
    ctx.restore();
  }
  const scene = getCurrentSceneTheme().id;
  for (const road of roads) courseArt.road(road, scene);
  for (const gap of cliffs) {
    if (gap.x < canvas.width && gap.x + gap.w > 0) courseArt.gap(gap, scene);
  }
  drawObstacles();
  drawPowerups();
  drawMagnetField();
  drawCoins();
  drawCannonballs();
  drawBossChase();

// --- 地面划痕 ---
state.skidMarks.forEach(m => {
  ctx.fillStyle = `rgba(55, 55, 55, ${m.life * 0.28})`;
  ctx.fillRect(m.x, m.y, m.w, m.h);
});

// --- 灰尘拖尾 ---
state.particles.forEach(p => {
  ctx.fillStyle = `rgba(180, 180, 180, ${p.life * 0.6})`;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
  ctx.fill();
});

// --- 火花 ---
state.sparks.forEach(s => {
  ctx.strokeStyle = `rgba(255, 190, 60, ${s.life * 0.9})`;
  ctx.lineWidth = Math.max(1, s.size);
  ctx.beginPath();
  ctx.moveTo(s.x, s.y);
  ctx.lineTo(s.x - s.vx * 1.4, s.y - s.vy * 0.6);
  ctx.stroke();
});
  // ---------------------------------


  drawRunnerEffects();
  drawPlayer();
  if (state.boss?.attack?.snapped) drawBiteImpact(state.boss.attack);
  drawDebugDistances();
  ctx.restore();
  drawDangerVignette();
  drawSandstormOverlay();
  if (useCompactStatus()) updateCompactStatus();
  else if (state.running && !state.paused && !state.tutorial) drawChallengeHint();
  if (state.running && !state.paused) {
    if (state.tutorial) {
      drawLessonArrow();
      if (state.boss?.pattern === chasePatterns.maze) drawNianStatus(state.boss);
      if (state.boss?.pattern === chasePatterns.desert) drawWormStatus(state.boss);
    } else if (!useCompactStatus()) drawBossStatus();
  }

  drawGameOver();
}
