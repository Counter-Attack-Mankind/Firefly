const festivalArt = new Image();
festivalArt.src = "art/nian.webp";
const festivalSprites = {
  fire: [112, 7, 378, 600],
  lion: [629, 90, 615, 420],
  crackers: [143, 634, 327, 620],
  drum: [664, 656, 544, 550]
};

function festivalSprite(name, x, y, w, h) {
  if (festivalArt.naturalWidth) {
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(festivalArt, ...festivalSprites[name], x - w / 2, y - h / 2, w, h);
  } else {
    ctx.fillStyle = name === "crackers" || name === "drum" ? "#ffdb5e" : "#fb482e";
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
  }
}

function festivalRing(x, y, radius, color, width) {
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
}

function drawNianStatus(boss) {
  const { hp, attack, phase } = boss;
  const struck = state.elapsed - boss.hitAt < 330;
  const warning = attack && attack.remaining > attack.spec.lead - 680;
  const text = hp === 0 ? "年兽已击退" : nianInstruction(attack);
  ctx.save();
  ctx.translate(16, 82);
  ctx.fillStyle = struck ? "#972621f5" : "#260e20f5";
  ctx.strokeStyle = warning ? "#ff6e35" : "#e5a150";
  ctx.lineWidth = warning ? 3 : 1.5;
  ctx.beginPath();
  ctx.roundRect(0, 0, 317, 73, 17);
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.arc(36, 36, 28, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = "#962017";
  ctx.fillRect(6, 6, 60, 60);
  if (bossArt.naturalWidth) ctx.drawImage(bossArt, 636, 504, 343, 283, 0, 7, 68, 58);
  ctx.restore();
  festivalRing(36, 36, 28, "#ffd47c", 2);
  ctx.fillStyle = "#ffdd99";
  ctx.textBaseline = "middle";
  ctx.font = "bold 18px Microsoft YaHei";
  ctx.fillText("年兽  " + hp + "/" + nianHealth, 74, 19);
  ctx.textAlign = "right";
  ctx.fillStyle = warning ? "#ff8a63" : "#fff4dd";
  ctx.fillText(text, 302, 19, 145);
  for (let i = 0; i < nianHealth; i++) {
    const x = 75 + i * 77;
    ctx.fillStyle = i < hp ? "#ff4030" : "#563340";
    ctx.beginPath();
    ctx.roundRect(x, 35, 73, 13, 4);
    ctx.fill();
    if (i < hp) {
      ctx.fillStyle = "#ffab53";
      ctx.fillRect(x + 3, 36, 67, 3);
    }
  }
  const line = phase === "retreat" || hp === 0 ? "爆竹驱岁 · 成功" :
    attack?.type === "drum" ? "跳起接下铲 · 连踩三鼓" :
    attack?.type === "rift" && attack.remaining > 0 ? "等火线合拢 · 看金色箭头起跳" :
    warning ? "吼声预警 · " + attack.spec.name : "接住鞭炮自动回掷 · 命中三次";
  ctx.textAlign = "left";
  ctx.fillStyle = warning ? "#ffad5d" : "#f9cca8";
  ctx.font = "bold 14px Microsoft YaHei";
  ctx.fillText(line, 75, 60, 223);
  ctx.restore();
}

function drawWarDrums(attack) {
  if (attack.biteAt != null) {
    ctx.globalAlpha = Math.max(0, 1 - (state.elapsed - attack.biteAt) / 340);
  }
  const ready = drumJumpDue(attack);
  for (let i = 0; i < drums.count; i++) {
    const x = drumX(attack, i);
    if (x < -95 || x > canvas.width + 95) continue;
    const active = ready && attack.stomps === i;
    const done = i < attack.stomps;
    const age = state.elapsed - attack.landedAt;
    ctx.save();
    ctx.translate(x, drums.top + 4);
    ctx.scale(1.14, 1);
    ctx.fillStyle = "#290f2866";
    ctx.beginPath();
    ctx.ellipse(0, 49, 76, 7, 0, 0, 2 * Math.PI);
    ctx.fill();
    const lacquer = ctx.createLinearGradient(-65, 0, 65, 0);
    ["#510d24", "#d83219", "#ff6231", "#c42316", "#520923"].forEach((color, n) =>
      lacquer.addColorStop(n / 4, color));
    ctx.fillStyle = lacquer;
    ctx.strokeStyle = "#571820";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-65, 0, 130, 50, 17);
    ctx.fill();
    ctx.stroke();
    for (const y of [10, 42]) {
      ctx.fillStyle = "#ffbf48";
      ctx.fillRect(-62, y - 2, 124, 4);
      for (let j = -52; j <= 52; j += 13) {
        ctx.fillStyle = "#ffe69a";
        ctx.beginPath();
        ctx.arc(j, y === 10 ? 17 : 35, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (active) {
      ctx.shadowColor = "#ffcc32";
      ctx.shadowBlur = 16;
    }
    festivalSprite("drum", 0, 0, 138, 28);
    ctx.strokeStyle = active || done ? "#fff88a" : "#ffc052";
    ctx.lineWidth = active ? 4 : 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 65, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = done ? "#ffe885" : "#6e1121";
    ctx.beginPath();
    ctx.arc(0, 26, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.font = "bold 24px Microsoft YaHei";
    ctx.fillStyle = done ? "#8b1718" : "#fff7bc";
    ctx.fillText(done ? "✓" : String(i + 1), 0, 26);
    if (active) {
      const y = -40 + Math.sin(state.elapsed / 90) * 4;
      ctx.font = "bold 24px Microsoft YaHei";
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#671029";
      ctx.strokeText("↑ 起跳", 0, y);
      ctx.fillText("↑ 起跳", 0, y);
    }
    if (i === attack.stomps - 1 && age < 400) {
      const t = age / 400;
      ctx.globalAlpha *= 1 - t;
      ctx.strokeStyle = "#fff5a2";
      ctx.beginPath();
      ctx.ellipse(0, -t * 50, 58 + t * 58, 12 + t * 28, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  const age = state.elapsed - attack.landedAt;
  if (attack.stomps === drums.count && age < 660) {
    const t = age / 660;
    ctx.translate(drumX(attack, 2), drums.top);
    ctx.globalAlpha = 1 - t;
    for (const radius of [100, 160]) {
      festivalRing(0, 0, 20 + radius * Math.sqrt(t), "#ffe176", 6 * (1 - t));
    }
    for (let i = 0; i < 40; i++) {
      const angle = (i + 0.5) * Math.PI / 40;
      const travel = (125 + i * 37 % 110) * t;
      ctx.fillStyle = ["#fffed9", "#ff5229", "#ffe15b"][i % 3];
      ctx.fillRect(travel * Math.cos(angle), 65 * t * t - travel * Math.sin(angle), 4, 8);
    }
  }
}

function drawLionAttack(attack) {
  const { remaining, spec } = attack;
  const origin = nianNose(state.boss) - 14;
  if (remaining > 0) {
    const aim = Math.min(1, (spec.lead - remaining) / (spec.lead - lionFlightMs));
    const end = canvas.width - origin;
    const line = new Path2D();
    const mouth = lionPathY(0) - 30 * nianRoar(attack);
    line.moveTo(origin, mouth);
    line.quadraticCurveTo(origin + 61, lionPathY(122), origin + 122, lionPathY(122));
    line.lineTo(canvas.width, lionPathY(end));
    const gradient = ctx.createLinearGradient(origin, 0, canvas.width, 0);
    gradient.addColorStop(0, "#ff6026");
    gradient.addColorStop(0.3, "#ff102b");
    gradient.addColorStop(0.72, "#ff143dd4");
    gradient.addColorStop(1, "#ff203000");
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = gradient;
    const fade = Math.min(1, remaining / lionFlightMs);
    for (const [width, opacity] of [[102, 0.12], [58, 0.19], [18, 0.36], [6, 1]]) {
      ctx.globalAlpha = opacity * fade;
      ctx.lineWidth = width;
      ctx.stroke(line);
    }
    ctx.strokeStyle = "#fff1ba";
    ctx.lineWidth = 3;
    for (let d = 125 + (state.elapsed * 0.28) % 86; d < end; d += 86) {
      ctx.globalAlpha = fade * Math.min(1, (end - d) / 160);
      const y = lionPathY(d);
      ctx.beginPath();
      ctx.moveTo(origin + d - 8, y - 7);
      ctx.lineTo(origin + d, y);
      ctx.lineTo(origin + d - 8, y + 7);
      ctx.stroke();
    }
    ctx.globalAlpha = fade;
    const radius = 14 + 29 * aim + 3 * Math.sin(state.elapsed / 42);
    const flame = ctx.createRadialGradient(origin, mouth, 0, origin, mouth, radius);
    flame.addColorStop(0, "#fffed1");
    flame.addColorStop(0.25, "#ffba33");
    flame.addColorStop(0.55, "#ff3413c5");
    flame.addColorStop(1, "#f01b0000");
    ctx.fillStyle = flame;
    ctx.fillRect(origin - radius, mouth - radius, 2 * radius, 2 * radius);
    ctx.restore();
  }
  for (let i = 3; i >= 0; i--) {
    const time = remaining + 48 * i;
    if (time > lionFlightMs) continue;
    const b = lionProjectile(time);
    if (b.x > canvas.width + 50) continue;
    ctx.globalAlpha = i ? (4 - i) * 0.13 : 1;
    festivalSprite("lion", b.x + b.w / 2, b.y + b.h / 2, b.w * 1.48, b.h * 1.13);
  }
}

function drawBiteImpact(attack) {
  const t = (state.elapsed - attack.biteAt - biteContactMs) / 310;
  if (t < 0 || t >= 1) return;
  ctx.save();
  ctx.translate(player.x, player.y - 75);
  ctx.globalAlpha = 1 - t;
  ctx.fillStyle = "#ff182435";
  ctx.fillRect(-player.x, -canvas.height, canvas.width, canvas.height * 2);
  ctx.shadowBlur = 14;
  ctx.shadowColor = "#ff1c03";
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(1, side);
    ctx.translate(0, -52 + 34 * Math.min(1, t * 5));
    ctx.fillStyle = "#fff3b8";
    ctx.beginPath();
    for (let i = -2; i <= 2; i++) {
      const x = 22 * i, y = -i * i * 3;
      ctx.moveTo(x - 10, y);
      ctx.lineTo(x, y + (Math.abs(i) === 1 ? 34 : 16));
      ctx.lineTo(x + 10, y);
    }
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawFirecracker(attack) {
  const { toss } = attack;
  if (attack.scored) return;
  if (attack.biteAt != null) return;
  const { x, y } = firecrackerPosition(attack);
  if (!toss && (x < 0 || x > canvas.width + 44)) return;
  ctx.save();
  if (toss) {
    const t = Math.min(1, (state.elapsed - toss.start) / throwDuration);
    const path = u => ({
      x: toss.x + (212 - toss.x) * u,
      y: toss.y + (groundY - 76 - toss.y) * u - 88 * Math.sin(Math.PI * u)
    });
    for (let i = 1; i <= 10; i++) {
      const p = path(Math.max(0, t - i * 0.023));
      ctx.fillStyle = i % 2 ? "#fff1a4" : "#ff5526";
      ctx.fillRect(p.x, p.y - i % 4 * 3, 9 - i / 2, 9 - i / 2);
    }
    const p = path(t);
    ctx.translate(p.x, p.y);
    ctx.rotate(-t * Math.PI * 3);
  } else {
    ctx.translate(x, y);
    const pulse = Math.sin(state.elapsed / 98);
    ctx.fillStyle = "#6a1024df";
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.fill();
    festivalRing(0, 0, 33 + 2 * pulse, "#ffe058", 3);
    ctx.rotate(pulse * 0.12);
  }
  ctx.shadowColor = "#ffca47";
  ctx.shadowBlur = 10;
  festivalSprite("crackers", 0, 0, 35, 63);
  ctx.restore();
}

function drawBlast(age) {
  const t = age / 700;
  if (!(t >= 0 && t < 1)) return;
  ctx.save();
  ctx.translate(206, groundY - 76);
  ctx.globalAlpha = 1 - t;
  festivalRing(0, 0, 18 + 108 * Math.sqrt(t), "#ffcd42", 8 * (1 - t));
  for (let i = 0; i < 56; i++) {
    const angle = i * 2.4;
    const d = (40 + i % 8 * 13) * Math.sqrt(t);
    const x = Math.cos(angle) * d;
    const y = Math.sin(angle) * d + t * t * 56;
    ctx.fillStyle = ["#ff362d", "#ffe25a", "#fff8d3"][i % 3];
    ctx.fillRect(x, y, 3 + i % 6, 3 + i % 4);
  }
  ctx.restore();
}

// The rift grows out of the pavement. Its two hot fronts meet on the
// jump cue, then the collision columns supply the height of each flame.
function drawFireRift(attack) {
  const { remaining, spec } = attack;
  if (remaining < -790) return;
  const time = spec.lead - remaining;
  const ready = remaining <= spec.cue;
  const progress = Math.min(1, time / (spec.lead - spec.cue));
  const edge = 135 * (1 - progress);
  const fade = Math.min(1, (790 + remaining) / 530);
  const pulse = Math.sin(time / 43);
  ctx.save();
  ctx.translate(player.x, groundY);
  ctx.globalAlpha = fade;
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 182);
  glow.addColorStop(0, ready ? "#ff6f0799" : "#c4001155");
  glow.addColorStop(0.65, "#ff27063b");
  glow.addColorStop(1, "#f40e0000");
  ctx.fillStyle = glow;
  ctx.fillRect(-185, -155, 370, 228);

  // Jagged branches stay attached to the fault throughout the charge.
  const crack = new Path2D();
  for (const s of [-1, 1]) {
    crack.moveTo(s * 141, 4);
    for (let i = 0; i < 17; i++) {
      const x = s * (136 - i * 8.5);
      const y = 4 + Math.sin(i * 7.8 + s) * 3;
      crack.lineTo(x, y);
      if (i % 4 === 2) {
        const length = 16 + i % 7 * 4;
        crack.lineTo(x + 11 * s, y + length * 0.4);
        crack.lineTo(x + 5 * s, y + length * 0.6);
        crack.lineTo(x + 25 * s, y + length);
        crack.moveTo(x, y);
      }
    }
  }
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#3e1221";
  ctx.lineWidth = 8;
  ctx.stroke(crack);
  ctx.save();
  ctx.beginPath();
  ctx.rect(-154, -10, 154 - edge, 64);
  ctx.rect(edge, -10, 154 - edge, 64);
  ctx.clip();
  ctx.shadowBlur = 14;
  ctx.shadowColor = "#ff3600";
  ctx.strokeStyle = "#fa3709";
  ctx.lineWidth = 5;
  ctx.stroke(crack);
  ctx.strokeStyle = ready ? "#fff792" : "#ffb238";
  ctx.lineWidth = 2;
  ctx.stroke(crack);
  ctx.restore();

  if (remaining > 0) {
    for (const s of [-1, 1]) {
      const x = s * (edge + 12);
      ctx.fillStyle = ready ? "#fff48e" : "#ffb446";
      ctx.beginPath();
      ctx.moveTo(x - s * 12, -4);
      ctx.lineTo(x, -14);
      ctx.lineTo(x + s * 10, -14);
      ctx.lineTo(x, -4);
      ctx.fill();
    }
    if (player.onGround && !state.tutorial) {
      ctx.save();
      ctx.translate(117, -141 + (ready ? 3 * pulse : 0));
      ctx.fillStyle = ready ? "#ffdf60" : "#3c0e20ee";
      ctx.strokeStyle = ready ? "#fff6bb" : "#ff7040";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-59, -20, 118, 40, 12);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = ready ? "#591717" : "#ffdd99";
      ctx.font = "bold 21px Microsoft YaHei";
      ctx.fillText(ready ? "↑ 起跳！" : "准备 " + (Math.ceil((remaining - spec.cue) / 100) / 10).toFixed(1), 0, 0);
      ctx.restore();
    }
  }
  // Each rising column has a moving outer tongue and incandescent core.
  for (const b of nianHitboxes(attack)) {
    const x = b.x + b.w / 2 - player.x;
    const heat = ctx.createLinearGradient(0, -b.h, 0, 3);
    heat.addColorStop(0, "#ff301000");
    heat.addColorStop(0.54, "#ff5317d9");
    heat.addColorStop(1, "#fff090");
    ctx.fillStyle = heat;
    ctx.beginPath();
    ctx.moveTo(x - 40, 3);
    for (let j = -3; j <= 3; j++) {
      const lean = 8 * Math.sin(time / 45 + j + x);
      const h = -b.h * (1 - Math.abs(j) * 0.12);
      ctx.quadraticCurveTo(x + j * 10 - lean, h * 0.4, x + j * 10 + lean, h);
    }
    ctx.lineTo(x + 40, 3);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 50, -b.h, 100, b.h + 2);
    ctx.clip();
    ctx.translate(x, 0);
    ctx.transform(1, 0, Math.sin(time / 49 + x) * 0.16, 1, 0, 0);
    // Reveal the tips first instead of flattening the whole flame into the floor.
    const full = 110 + 9 * Math.sin(x + time / 38);
    festivalSprite("fire", 0, full / 2 - b.h - 4, 67 + 11 * Math.cos(x + time / 31), full);
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.44;
    ctx.scale(-1, 1);
    festivalSprite("fire", 6, 48 - b.h * 0.74, 80, 96);
    ctx.restore();
  }
  ctx.globalCompositeOperation = "lighter";
  if (remaining <= 0 && remaining > -420) {
    const t = -remaining / 420;
    ctx.globalAlpha = 1 - t;
    ctx.fillStyle = "#ff9832";
    for (let i = 0; i < 22; i++) {
      const vx = (i * 107 % 247) - 123;
      const rise = (55 + i * 37 % 100) * 4 * t * (1 - t);
      ctx.fillRect(vx * (0.8 + t * 0.6), -rise, 3 + i % 4, 4 + i % 5);
    }
  }
  for (let i = 0; i < 58; i++) {
    const x = (i * 89 % 270) - 135;
    if (Math.abs(x) < edge) continue;
    const f = (time / (350 + i * 13 % 440) + i * 0.618) % 1;
    const burst = remaining <= 0 && remaining >= -400;
    const rise = burst ? 100 + i % 7 * 11 : 18 + progress * (30 + i % 5 * 8);
    ctx.globalAlpha = (1 - f) * fade;
    ctx.fillStyle = i % 3 ? "#ff6114" : "#fff079";
    ctx.fillRect(x + Math.sin(i + f * 6) * f * 25, -rise * f, 2 + i % 2, burst ? 8 : 4);
  }
  ctx.restore();
}

function drawNianAttack(attack) {
  const { type, remaining, spec } = attack;
  const elapsed = spec.lead - remaining;
  ctx.save();
  if (elapsed < 700) {
    for (let i = 0; i < 3; i++) {
      const p = (elapsed - 105 * i) / 475;
      if (p < 0 || p >= 1) continue;
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = "#ffdc7a";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(205, groundY - 75, 22 + 115 * p, -0.87, 0.72);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  if (type === "rift") {
    drawFireRift(attack);
  } else if (type === "lion") {
    drawLionAttack(attack);
  } else if (type === "drum") {
    drawWarDrums(attack);
  }
  ctx.restore();
  drawFirecracker(attack);
  drawBlast(state.elapsed - state.boss.hitAt);
}
