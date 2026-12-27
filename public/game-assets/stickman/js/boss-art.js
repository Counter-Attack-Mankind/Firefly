// The atlas faces right. Keep the helicopter's emitter and launcher in world space.
function helicopterPose() {
  const t = state.elapsed / 1000;
  const a = state.boss.attack;
  const y = 199 + 12 * Math.sin(t * 3.4);
  const lock = a?.type === "beam" ? Math.max(0, Math.min(1, (a.spec.lead - a.remaining) / 480, (500 + a.remaining) / 285)) : 0;
  const aim = lock * lock * (3 - 2 * lock);
  return {
    x: canvas.width + 8 - 272 * state.boss.approach + 8 * Math.sin(t * 2),
    y: y + (groundY - 78 - chaseAttacks.beam.h / 2 + 19 - y) * aim
  };
}

function drawInfrared(y, height, remaining) {
  if (remaining <= -195) return;
  const heli = helicopterPose();
  const x = heli.x + 19;
  const center = y + height / 2;
  const emitter = heli.y - 19 - center;
  const firing = remaining <= 0;
  const charge = Math.max(0, Math.min(1, 1 - remaining / 940));
  const pulse = Math.sin(state.elapsed * 0.038);
  ctx.save();
  ctx.translate(0, center);
  const halo = ctx.createLinearGradient(0, -height, 0, height);
  const colors = firing
    ? ["#ff002000", "#ff0025be", "#ff3855", "#fffbdd", "#ff3855", "#ff0025be", "#ff002000"]
    : ["#ff002000", "#ff0f4228", "#ff175044", "#ff243997", "#ff175044", "#ff0f4228", "#ff002000"];
  [0, 0.25, 0.39, 0.5, 0.61, 0.75, 1].forEach((stop, i) => halo.addColorStop(stop, colors[i]));
  ctx.fillStyle = halo;
  ctx.fillRect(0, -height, x, height * 2);
  ctx.shadowColor = "#ff1433";
  ctx.shadowBlur = firing ? 17 : 6;
  if (!firing) {
    // Two rails bracket the dangerous band. The brackets close on the runner.
    ctx.setLineDash([19, 8]);
    ctx.lineDashOffset = state.elapsed * 0.14;
    ctx.strokeStyle = "#ff5871";
    ctx.lineWidth = 1.8;
    for (const sign of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, sign * height / 2);
      ctx.lineTo(x - 115, sign * height / 2);
      ctx.lineTo(x, emitter);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.strokeStyle = charge > 0.55 ? "#ffede1" : "#ff3549";
    ctx.lineWidth = 2.5;
    for (const sign of [-1, 1]) {
      const left = player.x + sign * (32 + 175 * (1 - charge) ** 2);
      ctx.beginPath();
      ctx.moveTo(left - sign * 10, -15);
      ctx.lineTo(left, -15);
      ctx.lineTo(left, 15);
      ctx.lineTo(left - sign * 10, 15);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = "#fff8d5";
    ctx.fillRect(0, -4 - pulse, x, 8 + 2 * pulse);
    for (let i = 0; i < 35; i++) {
      const d = (state.elapsed * 1.62 + 71 * i) % x;
      const offset = (i % 2 ? -1 : 1) * (6 + i % 13);
      ctx.fillRect(x - d, offset, 10 + i % 6 * 6, 1.6);
    }
  }
  ctx.translate(x, emitter);
  ctx.globalCompositeOperation = "lighter";
  const size = firing ? 61 + pulse * 6 : 15 + 24 * charge + pulse * 2;
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, size);
  glow.addColorStop(0, "#fffbd1");
  glow.addColorStop(0.24, "#ff8253");
  glow.addColorStop(0.54, "#ff002d92");
  glow.addColorStop(1, "#ff001000");
  ctx.fillStyle = glow;
  ctx.fillRect(-size, -size, 2 * size, 2 * size);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ffc2a1";
  for (let i = 0; i < 22; i++) {
    const u = (i / 22 + state.elapsed / 400) % 1;
    const d = firing ? 90 * u : 70 * (1 - u);
    ctx.rotate(2.4);
    ctx.globalAlpha = firing ? 1 - u : u * charge;
    ctx.fillRect(d, 0, firing ? 16 : 6, 1.8);
  }
  ctx.restore();
}

function drawHelicopter(t) {
  const { x, y } = helicopterPose();
  if (!state.boss.attack) {
    const light = ctx.createLinearGradient(0, y, 0, groundY);
    light.addColorStop(0, "#c4faffaf");
    light.addColorStop(1, "#86eaff10");
    ctx.fillStyle = light;
    const lock = player.x + 80 * Math.sin(t * 3);
    ctx.beginPath();
    ctx.moveTo(x + 19, y - 19);
    ctx.lineTo(lock - 64, groundY);
    ctx.lineTo(lock + 64, groundY);
    ctx.fill();
  }
  ctx.translate(x, y);
  ctx.scale(-0.25, 0.25);
  ctx.translate(-1024, -452);
  // Mask the stationary rotor, retaining the mast and tail assembly.
  ctx.save();
  ctx.clip(new Path2D("M0 105 H140 L150 254 L340 230 L465 170 L550 154 V77 H644 V150 L702 159 L725 186 L1024 198 V460 H0 Z"));
  ctx.drawImage(bossArt, 0, 0);
  ctx.restore();
  ctx.translate(598, 116);
  ctx.scale(1, 0.145);
  ctx.fillStyle = "#b2deff44";
  ctx.beginPath();
  ctx.arc(0, 0, 405, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(t * 21);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = "#151e39";
    ctx.fillRect(0, -28, 410, 56);
    ctx.fillStyle = "#9ec5ef";
    ctx.fillRect(25, -25, 370, 13);
    ctx.fillStyle = "#ffbd40";
    ctx.fillRect(339, -24, 70, 47);
  }
}

// Coordinates in bosses.png. The four legs share a two-link skeleton, each with
// a separate ground contact phase. Solve for the knee from the moving hoof.
const nianBody = new Path2D("M0 490 H1024 V771 L808 777 L780 809 L724 809 L680 850 L580 878 L532 866 L414 920 L393 861 L297 838 L240 810 L290 765 L0 765 Z");
function drawNianLeg(front, far, phase, bounce) {
  const hip = front ? 665 : 360;
  const kneeDirection = front ? -1 : 1;
  const stride = phase % 1;
  const contact = stride < 0.38;
  const swing = (stride - 0.38) / 0.62;
  const dx = (contact ? 1 - 2 * stride / 0.38 : -Math.cos(swing * Math.PI)) * 136;
  const dy = 183 - bounce - (contact ? 0 : 84 * Math.sin(swing * Math.PI));
  const bend = kneeDirection * Math.sqrt(Math.max(0, 128 ** 2 / (dx * dx + dy * dy) - 0.25));
  const kx = dx / 2 + dy * bend;
  const ky = dy / 2 - dx * bend;
  ctx.save();
  ctx.translate(hip, 758 + bounce);
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(kx, ky);
  ctx.lineTo(dx, dy);
  for (const [width, color] of [[63, "#290f20"], [48, far ? "#71311c" : "#a45221"],
    [30, far ? "#b27325" : "#f4a126"], [10, far ? "#ecaa49" : "#fff092"]]) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  ctx.drawImage(bossArt, 177, 761, 80, 79, kx - 39, ky - 39, 78, 78);
  ctx.translate(dx, dy);
  ctx.rotate(contact ? 0 : 0.5 * Math.cos(swing * Math.PI));
  ctx.translate(-885, -915);
  ctx.clip(new Path2D("M847 920 L865 893 L911 880 L968 922 V954 H843 Z"));
  ctx.drawImage(bossArt, 829, 870, 144, 90, 829, 870, 144, 90);
  ctx.restore();
}

function drawNian(t) {
  const stride = t * 2;
  const bounce = -12 - 21 * Math.cos(stride * Math.PI * 2);
  ctx.scale(0.245, 0.245);
  ctx.translate(-975, -974);
  drawNianLeg(false, true, stride + 0.12, bounce);
  drawNianLeg(true, true, stride + 0.62, bounce);
  ctx.save();
  ctx.translate(0, bounce);
  ctx.clip(nianBody);
  ctx.drawImage(bossArt, 0, 484, 1024, 497, 0, 484, 1024, 497);
  ctx.restore();
  drawNianLeg(false, false, stride, bounce);
  drawNianLeg(true, false, stride + 0.5, bounce);
}

function nianRoar(attack) {
  const age = attack ? attack.spec.lead - attack.remaining : Infinity;
  return age < 690 ? Math.sin(Math.PI * age / 690) : 0;
}

function drawBossChase() {
  const boss = state.boss;
  if (!boss || boss.phase === "drain") return;
  const { pattern, attack } = boss;
  if (pattern === chasePatterns.desert) {
    drawSandworm(boss);
    return;
  }
  const t = state.elapsed / 1000;
  ctx.save();
  if (bossArt.naturalWidth && pattern === chasePatterns.city) {
    drawHelicopter(t);
  } else if (bossArt.naturalWidth) {
    const nose = nianNose(boss);
    ctx.fillStyle = pattern.color;
    for (let i = 0; i < 18; i++) {
      const age = (t * 2.3 + i / 18) % 1;
      ctx.globalAlpha = 0.85 * (1 - age);
      const x = nose - 32 - age * 162;
      const y = groundY - (9 + i % 5 * 7) * Math.sin(age * Math.PI);
      ctx.fillRect(x, y, 6, 2);
    }
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.rect(0, -canvas.height, canvas.width, canvas.height + groundY);
    ctx.clip();
    ctx.translate(nose, groundY);
    const roar = nianRoar(attack);
    const hitAge = state.elapsed - boss.hitAt;
    const recoil = hitAge >= 0 && hitAge < 500 ? Math.sin(Math.PI * Math.sqrt(hitAge / 500)) : 0;
    ctx.translate(-155 - recoil * 54, 0);
    ctx.rotate(-0.19 * roar - 0.23 * recoil);
    ctx.translate(155, 0);
    const bite = biteProgress(attack);
    if (bite) {
      const snap = Math.max(0, 1 - Math.abs(state.elapsed - attack.biteAt - biteContactMs) / 125);
      ctx.rotate(-0.18 * Math.sin(Math.PI * bite) + 0.14 * snap);
      ctx.scale(1 + 0.22 * bite, 1 + 0.22 * bite - 0.15 * snap);
    }
    drawNian(t);
  }
  ctx.restore();
  if (attack) drawBossAttack(attack);
}
