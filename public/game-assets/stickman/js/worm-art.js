const wormAtlas = new Image();
wormAtlas.src = "art/dune-worm.webp";
const wormSprites = {
  head: [34, 40, 585, 551], plate: [695, 32, 483, 554],
  stone: [52, 679, 540, 530], fin: [657, 644, 567, 577]
};

function wormSprite(name, x, y, w, h) {
  if (wormAtlas.naturalWidth) {
    ctx.drawImage(wormAtlas, ...wormSprites[name], x - w / 2, y - h / 2, w, h);
  } else {
    ctx.fillStyle = "#582743";
    ctx.strokeStyle = "#ffa63c";
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (name === "fin") {
      ctx.moveTo(x - w / 2, y + h / 2);
      ctx.lineTo(x, y - h / 2);
      ctx.lineTo(x + w / 2, y + h / 2);
      ctx.closePath();
    } else {
      ctx.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.stroke();
  }
}

function drawWormCrystal(x, y, size, lit) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 20, size / 20);
  const path = new Path2D("M0 -21 L15 -3 L11 10 L0 21 L-11 10 L-15 -3 Z");
  ctx.strokeStyle = lit ? "#d4fffb" : "#987163";
  ctx.lineWidth = 2;
  ctx.fillStyle = lit ? "#006f92" : "#422839";
  if (lit) {
    ctx.shadowColor = "#20f8ff";
    ctx.shadowBlur = 10;
  }
  ctx.fill(path);
  ctx.stroke(path);
  if (lit) {
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#47f6e8";
    ctx.fill(new Path2D("M0 -18 L6 -3 L0 15 L-8 -3 Z M6 -3 L13 -3 L0 -18 Z"));
    ctx.fillStyle = "white";
    ctx.fill(new Path2D("M-12 -3 L0 -18 L-5 -3 Z"));
  }
  ctx.restore();
}

function drawWormStatus(boss) {
  const { attack, phase } = boss;
  const cue = attack && wormCue(attack);
  const left = boss.lessonType ? 1 : wormSeals;
  const text = phase === "retreat" ? "破甲成功" : phase === "intro" ? "沙海震动" : wormInstruction(attack);
  ctx.save();
  ctx.translate(16, 82);
  ctx.fillStyle = "#211427f2";
  ctx.strokeStyle = cue ? "#fff7c9" : "#d29436";
  ctx.lineWidth = cue ? 3 : 1.5;
  ctx.beginPath();
  ctx.roundRect(0, 0, 318, 72, 17);
  ctx.fill();
  ctx.stroke();
  wormSprite("head", 35, 36, 60, 57);
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffdc91";
  ctx.font = "bold 18px Microsoft YaHei";
  const furious = !boss.lessonType && boss.hp === 1 && !attack?.scored;
  if (furious) ctx.fillStyle = "#ff9058";
  ctx.fillText(furious ? "沙虫·狂怒" : "巨型沙虫", 73, 20, 81);
  for (let i = 0; i < left; i++) drawWormCrystal(171 + i * 24, 20, 12, i < boss.hp);
  ctx.fillStyle = "#c4f6ff";
  ctx.textAlign = "right";
  ctx.font = "bold 15px Microsoft YaHei";
  ctx.fillText("晶核 " + boss.hp + " / " + left, 303, 20);
  ctx.lineWidth = 1;
  ctx.fillStyle = "#ffffff20";
  ctx.fillRect(74, 36, 229, 1);
  ctx.fillStyle = "#e9ab67";
  ctx.textAlign = "left";
  ctx.font = "bold 15px Microsoft YaHei";
  ctx.fillText(attack?.spec.name ?? "沙海追逐", 74, 54);
  ctx.textAlign = "right";
  ctx.fillStyle = cue || attack?.scored ? "#7bfff3" : "#fff6cc";
  ctx.font = "bold 18px Microsoft YaHei";
  ctx.fillText(text, 303, 54, 145);
  ctx.restore();
}

// Particles follow the simulation clock, including when tutorial playback rewinds.
function sandSpray(x, radius, height, phase, intensity = 1) {
  ctx.save();
  for (let i = 0; i < 36; i++) {
    const u = (i * 0.271 + phase / (390 + i % 7 * 44)) % 1;
    const side = i % 2 ? -1 : 1;
    const dx = side * radius * (0.35 + 0.65 * u) * (0.5 + (i * 13 % 11) / 17);
    const dy = height * u * (1 - u) * 4 * (0.25 + (i * 17 % 19) / 23);
    ctx.globalAlpha = (1 - u) * intensity;
    ctx.fillStyle = ["#ffdb8f", "#ef9348", "#ffbb55", "#783440"][i % 4];
    ctx.fillRect(x + dx, groundY - 1 - dy, i % 4 + 2, i % 5 + 2);
  }
  ctx.restore();
}

function drawBurrower(boss) {
  const pose = wormPose(boss);
  const { x, y, angle, dive, charge, hit, collapse, furious } = pose;
  if (collapse === 1) return;
  const t = state.elapsed / 1000;
  const wave = d => {
    const tail = smoothStep(d / 215);
    const undulation = Math.sin(t * 6.1 - d * 0.038) * Math.sin(d * 0.014);
    return y + tail * (39 + charge * 102 - dive * 95) + 36 * undulation;
  };
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, canvas.width, groundY + 3);
  ctx.clip();
  // Orient each segment along the local tangent of the body.
  for (let i = 9; i >= 1; i--) {
    const d = i * 25 + 36;
    const size = 126 - i * 6;
    ctx.save();
    ctx.translate(x - d, wave(d));
    ctx.rotate(Math.atan2(wave(d - 4) - wave(d + 4), 8) * 0.74);
    wormSprite("plate", 0, 0, size * 0.76, size);
    ctx.restore();
  }
  if (furious) drawWormHeat(pose);
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (hit > 0) {
    ctx.shadowColor = "#36ffff";
    ctx.shadowBlur = 21 * hit;
  }
  if (furious) {
    ctx.shadowColor = "#ff420c";
    ctx.shadowBlur = 17;
  }
  wormSprite("head", 0, 0, 165 + 7 * charge, 152 + 6 * charge);
  ctx.shadowBlur = 0;
  const glow = ctx.createRadialGradient(29, 22, 1, 29, 22, 14 + charge * 23);
  glow.addColorStop(0, "#fffbcb");
  glow.addColorStop(0.4, "#ff6a19a8");
  glow.addColorStop(1, "#ff310000");
  ctx.fillStyle = glow;
  ctx.fillRect(-14, -18, 86, 86);
  ctx.restore();
  sandSpray(x - 58, 125, 41 + 110 * collapse, state.elapsed, 1 - Math.max(dive, collapse));
  if (collapse > 0) sandSpray(x, 185, 167, state.elapsed, Math.sin(collapse * Math.PI));
}

function drawWormBreach(attack) {
  const { remaining, spec } = attack;
  const x = player.x;
  const age = spec.lead - remaining;
  const rise = wormBreach(attack);
  const charging = Math.min(1, age / (spec.lead - (spec.firstCue ?? spec.cue)));
  const cue = wormCue(attack);
  const opacity = smoothStep((remaining + 730) / 530);
  const width = 65 + 115 * (1 - charging);
  ctx.save();
  ctx.translate(x, groundY);
  ctx.globalAlpha = opacity;
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 150);
  glow.addColorStop(0, "#ff8009a9");
  glow.addColorStop(1, "#ff4c0000");
  ctx.fillStyle = glow;
  ctx.fillRect(-150, -150, 300, 225);
  for (let i = 0; i < 4; i++) {
    const u = (i / 4 + age / 790) % 1;
    ctx.globalAlpha = opacity * (1 - u);
    ctx.strokeStyle = charging === 1 ? "#99fff1" : "#ff8b40";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 5, 55 + 115 * u, 5 + 23 * u, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = opacity;
  ctx.fillStyle = "#2d1527";
  ctx.beginPath();
  ctx.ellipse(0, 3, 83 * charging, 4 + 10 * charging, 0, 0, Math.PI * 2);
  ctx.fill();
  if (remaining > 0) {
    // The gauge is below the feet, away from the airborne runner.
    const color = charging === 1 ? "#8dffee" : "#ffbc54";
    ctx.fillStyle = "#251732ed";
    ctx.beginPath();
    ctx.roundRect(-98, 15, 196, 35, 12);
    ctx.fill();
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = i < Math.floor(charging * 10) ? color : "#fff2d133";
      ctx.fillRect(-85 + i * 17.4, 40, 14, 4);
    }
    ctx.fillStyle = color;
    ctx.font = "bold 16px Microsoft YaHei";
    ctx.textAlign = "center";
    ctx.fillText(cue === "second" ? "↑ 再跳！" : cue ? "↑ 现在跳！" :
      charging === 1 ? wormInstruction(attack) : spec.firstCue ? "↑↑  蓄力 · 二段跳" : "↑  蓄力 · 一段跳", 0, 34);
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * width, 0);
      ctx.scale(s, 1);
      ctx.fillStyle = color;
      ctx.fill(new Path2D("M0 -10 L19 -30 L29 -30 L11 -10 Z M0 0 L23 0 L23 -6 L0 -6 Z"));
      ctx.restore();
    }
  }
  if (rise) {
    ctx.beginPath();
    ctx.rect(-95, -rise, 190, rise + 6);
    ctx.clip();
    for (let i = 4; i > 0; i--) {
      const y = 64 - rise + i * 31;
      if (y > 47) continue;
      ctx.save();
      ctx.translate(Math.sin(age / 58 + i * 0.6) * i * 2, y);
      ctx.rotate(-Math.PI / 2);
      wormSprite("plate", 0, 0, 96, 137 - i * 6);
      ctx.restore();
    }
    ctx.translate(0, 54 - rise);
    ctx.rotate(-Math.PI / 2);
    wormSprite("head", 0, 0, 119, 140);
  }
  ctx.restore();
  sandSpray(x, 95 + 40 * (1 - charging), 29 + 1.52 * rise, age, opacity);
  if (!state.tutorial && remaining > 0 && (player.onGround || cue === "second")) {
    drawActionPrompt(x + 117, groundY - 136, cue ? wormInstruction(attack) : spec.name, !!cue);
  }
}

function drawLavaShot(attack) {
  const { remaining, spec } = attack;
  const charge = smoothStep((spec.lead - remaining) / 560);
  const locked = remaining <= spec.cue;
  ctx.save();
  if (remaining > 0) {
    ctx.globalAlpha = charge * Math.min(1, remaining / spec.flight);
    const band = ctx.createLinearGradient(215, 0, canvas.width, 0);
    band.addColorStop(0, "#ffb532");
    band.addColorStop(0.38, "#ff331a");
    band.addColorStop(1, "#ff322100");
    const path = new Path2D();
    path.moveTo(215, groundY - 117);
    for (let i = 1; i <= 30; i++) {
      const p = wormRock({ spec, remaining: spec.flight * (1 - i / 30) });
      path.lineTo(p.x, p.y);
    }
    path.lineTo(canvas.width, groundY - 117);
    ctx.strokeStyle = band;
    ctx.lineWidth = 59;
    ctx.globalAlpha *= 0.28;
    ctx.stroke(path);
    ctx.globalAlpha = charge * Math.min(1, remaining / spec.flight);
    ctx.lineWidth = 4;
    ctx.stroke(path);
    ctx.setLineDash([12, 15]);
    ctx.lineDashOffset = -state.elapsed * 0.13;
    ctx.strokeStyle = "#ffe497";
    ctx.lineWidth = 2;
    ctx.stroke(path);
    if (!state.tutorial && remaining > 80 && !state.downPressed) {
      ctx.globalAlpha = 1;
      ctx.setLineDash([]);
      drawActionPrompt(player.x + 110, 158, locked ? "↓ 下铲" : "熔岩吐息", locked);
    }
  }
  ctx.restore();
  const { x, y } = remaining > spec.flight ? { x: 215, y: groundY - 117 } : wormRock(attack);
  if (x > canvas.width + 220) return;
  const size = 78 * smoothStep((spec.lead - remaining - 550) / (spec.lead - spec.flight - 550));
  if (size <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  if (remaining < spec.flight) {
    const length = Math.min(x - 215, 142);
    const trail = ctx.createLinearGradient(-length, 0, 0, 0);
    trail.addColorStop(0, "#ff420000");
    trail.addColorStop(0.65, "#ff6911a6");
    trail.addColorStop(1, "#fff2a4");
    ctx.fillStyle = trail;
    for (let i = -4; i <= 4; i++) {
      const span = length * (1 - Math.abs(i) / 8);
      ctx.fillRect(-span, i * 6 + 3 * Math.sin(i + remaining / 23), span, 6);
    }
  }
  ctx.shadowColor = "#ff6017";
  ctx.shadowBlur = 18;
  ctx.rotate(state.elapsed / 91);
  wormSprite("stone", 0, 0, size, size);
  ctx.restore();
}

function drawFinWave(attack) {
  const cue = wormCue(attack);
  if (attack.remaining > 0) {
    ctx.save();
    ctx.fillStyle = "#ff923433";
    ctx.fillRect(player.x, groundY - 6, canvas.width - player.x, 8);
    for (let i = 0; i < 5; i++) {
      const x = player.x + (attack.remaining + i * 116) * 0.62;
      ctx.fillStyle = "#ffd569";
      ctx.fillRect(x - 20, groundY + 7, 40, 4);
    }
    ctx.restore();
  }
  for (const box of wormFins(attack)) {
    const x = box.x + box.w / 2;
    ctx.save();
    ctx.translate(x, groundY + 2);
    ctx.fillStyle = "#3517299a";
    ctx.beginPath();
    ctx.ellipse(0, 3, 55, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(0.035 * Math.sin(x / 31));
    wormSprite("fin", 0, -box.h / 2, 82, box.h + 6);
    ctx.restore();
    sandSpray(x, 52, 34, state.elapsed + x, 0.8);
  }
  if (!state.tutorial && (cue || attack.remaining > 0)) {
    drawActionPrompt(player.x + 126, 182, cue === "second" ? "↑ 再跳" : cue === "first" ? "↑ 起跳" : "刃鳍连潮 ↑↑", !!cue);
  }
}

function drawWormHeat(pose) {
  // Heat stays in the gaps in the dorsal armor, never at the runner's feet.
  const t = state.elapsed;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 22; i++) {
    const u = (t / (395 + (i % 4) * 58) + i * 0.289) % 1;
    const x = pose.x - 21 - u * (78 + i * 5);
    const y = pose.y - 32 - Math.sin(u * Math.PI) * (30 + i % 5 * 9) + (i % 4) * 9;
    ctx.globalAlpha = Math.sin(u * Math.PI) * 0.73;
    paintLine(ctx, i % 2 ? "#ff7638" : "#ffca5a", 1 + i % 3, x, y, x + 3 + i % 8, y + 4);
  }
  ctx.restore();
}

function drawCoreImpact(attack, age) {
  const t = Math.min(1, age / 770);
  const hitX = attack.impactOffset;
  ctx.save();
  ctx.translate(hitX, -58);
  const flare = ctx.createRadialGradient(0, 0, 4, 0, 0, 118);
  flare.addColorStop(0, "#ecfffb");
  flare.addColorStop(0.22, "#53fff7ca");
  flare.addColorStop(1, "#20dffc00");
  ctx.globalAlpha = Math.max(0, 1 - t * 2);
  ctx.fillStyle = flare;
  ctx.fillRect(-120, -120, 240, 240);
  ctx.globalAlpha = 1 - t;
  const r = 20 + 120 * Math.sqrt(t);
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * 0.37, 0, 0, Math.PI * 2);
  ctx.lineWidth = 6 * (1 - t);
  ctx.strokeStyle = "#9cfff2";
  ctx.stroke();
  ctx.shadowColor = "#25f9ff";
  ctx.shadowBlur = 5;
  for (let i = 0; i < 27; i++) {
    const a = Math.PI * (0.05 + (i * 0.749 % 0.9));
    const speed = 60 + (i * 47) % 179;
    const dx = Math.cos(a) * speed * t;
    const dy = 172 * t * t - Math.sin(a) * speed * 1.64 * t;
    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate(a + 2 * Math.PI * t);
    const size = (1 - t) * (0.48 + i % 4 * 0.22);
    ctx.scale(size, size);
    paintShape(ctx, "M-4 1 L0 -14 L5 4 L1 10Z", i % 3 ? "#21fff9" : "#ffea99", "#ffffff", 1.35);
    ctx.restore();
  }
  ctx.restore();
}

function drawCoreTarget(attack, x) {
  const reach = coreReach(attack);
  const dx = Math.min(reach, Math.max(-reach, player.x - x));
  const lock = attack.plunge ? smoothStep((player.vy + 12) / 19) : 0;
  const pos = dx * lock;
  const gradient = ctx.createLinearGradient(0, -55, 0, -188);
  gradient.addColorStop(0, "#51ffe87a");
  gradient.addColorStop(1, "#66fffa00");
  ctx.fillStyle = gradient;
  ctx.fillRect(-reach, -188, reach * 2, 130);
  ctx.fillStyle = "#93ffec";
  ctx.shadowBlur = 10;
  ctx.shadowColor = "#2ffff5";
  ctx.fillRect(-reach, -59, reach * 2, 4);
  ctx.translate(pos, -57);
  drawWormCrystal(0, Math.sin(state.elapsed / 80) * 3, 22, true);
  if (attack.plunge && Math.abs(player.x - x) < reach + 40) {
    const top = Math.min(0, player.y - wormCoreY);
    const offset = player.x - x - pos;
    ctx.globalAlpha = 0.6;
    for (const side of [-1, 1]) {
      paintLine(ctx, "#a9ffff", 3, 12 * side, -14, offset + 20 * side, top);
    }
  } else {
    ctx.translate(0, -53 + Math.sin(state.elapsed / 75) * 4);
    paintShape(ctx, "M-16 -6 L0 6 L16 -6 L16 2 L0 14 L-16 2 Z M-16 -21 L0 -9 L16 -21 L16 -13 L0 -1 L-16 -13 Z", "#93ffec", null);
  }
}

function drawExposedCore(attack) {
  const x = wormCoreX(attack);
  const now = state.elapsed;
  const age = attack.scored ? now - attack.hitAt : 0;
  const cue = wormCue(attack);
  ctx.save();
  ctx.translate(x, groundY);
  ctx.globalAlpha = 1 - smoothStep((age - 420) / 230);
  ctx.fillStyle = "#481730c2";
  ctx.beginPath();
  ctx.ellipse(0, 3, 111, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.rect(-125, -85, 250, 89);
  ctx.clip();
  ctx.translate(0, attack.scored ? smoothStep(age / 500) * 65 : 0);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * (46 + (attack.scored ? smoothStep(age / 430) * 47 : 0)), 2);
    ctx.scale(side, 1);
    ctx.rotate(0.48);
    wormSprite("plate", 0, 0, 101, 105);
    ctx.restore();
  }
  wormSprite("plate", 0, -4, 114, 115);
  ctx.restore();
  ctx.globalAlpha = 1;
  if (!attack.scored) drawCoreTarget(attack, x);
  else if (age < 770) drawCoreImpact(attack, age);
  ctx.restore();
  if (age < 650) sandSpray(x, 115, 34, now, attack.scored ? 0.3 : 0.8);
  if (!state.tutorial && !attack.scored && attack.remaining > -215) {
    drawActionPrompt(player.x + 130, 154, cue === "plunge" ? "↓ 下铲反踏" :
      cue ? "↑ 起跳" : attack.plunge ? "准备击破" : "晶核反踏 ↑↓", !!cue);
  }
}

function drawSandworm(boss) {
  ctx.save();
  ctx.imageSmoothingQuality = "high";
  drawBurrower(boss);
  const attack = boss.attack;
  switch (attack?.type) {
    case "surge":
    case "eruption": drawWormBreach(attack); break;
    case "rock": drawLavaShot(attack); break;
    case "fins": drawFinWave(attack); break;
    case "core": drawExposedCore(attack); break;
  }
  ctx.restore();
}
