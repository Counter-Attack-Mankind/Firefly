// All cue positions and hazards come from the same moving encounter as the hit test.
function drawChallenge(o) {
  if (o.x > canvas.width + 84) return;
  ctx.save();
  ctx.lineJoin = ctx.lineCap = "round";
  if (o.protected) ctx.globalAlpha = 0.35;
  if (o.type === "grid") {
    for (const box of challengeBoxes(o)) drawElectricFence(box);
  } else if (o.type === "gong") drawGong(o);
  else drawWindCorridor(o);
  ctx.restore();
}

function drawChallengeHint() {
  const o = obstacles.find(o => o.challenge && !o.passed && !o.protected && o.x < canvas.width - 28);
  if (!o) return;
  drawActionPrompt(115, 118, challengeHint(o), !!challengeCue(o));
}

function drawElectricFence(box) {
  if (box.x > canvas.width + 30) return;
  ctx.save();
  const high = box.high;
  const color = high ? "#ff436e" : "#28cdff";
  const light = high ? "#ffb386" : "#67fff3";
  const time = state.elapsed;
  const height = box.h;
  ctx.translate(box.x + box.w / 2, box.y);
  const glow = ctx.createLinearGradient(-43, 0, 43, 0);
  glow.addColorStop(0, color + "00");
  glow.addColorStop(0.5, color + "be");
  glow.addColorStop(1, color + "00");
  ctx.fillStyle = glow;
  ctx.fillRect(-43, 0, 86, height);
  ctx.fillStyle = "#10162aa0";
  ctx.fillRect(-20, 0, 40, height);
  for (let i = 0; i < 2; i++) {
    const side = i ? -1 : 1;
    const x = 22 * side;
    paintLine(ctx, "#101532", 7, x, 2, x, height - 1);
    paintLine(ctx, color, 3, x, 2, x, height - 1);
    for (let y = height - 30; y >= 10; y -= 32) {
      paintLine(ctx, "#373654", 6, x - 4, y, x + 4, y);
      paintLine(ctx, "#e0f7ff", 2, x - 3, y - 2, x + 3, y - 2);
    }
  }
  ctx.shadowBlur = 7;
  ctx.shadowColor = color;
  ctx.beginPath();
  for (let i = 0; i < height / 24; i++) {
    const top = 23 * i;
    const offset = 14 * Math.sin(i * 7.1 + Math.floor(time / 60) * 2);
    const side = i % 2 ? 1 : -1;
    ctx.moveTo(-19 * side, top);
    ctx.lineTo(offset, top + 9);
    ctx.lineTo(offset - 8 * side, top + 13);
    ctx.lineTo(19 * side, Math.min(top + 23, height));
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = "white";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.shadowBlur = 0;
  for (const y of [0, height]) {
    ctx.save();
    ctx.translate(0, y);
    if (!y) ctx.scale(1, -1);
    paintShape(ctx, "M-33 3 V-7 L-23 -14 H23 L33 -7 V3Z", "#394570");
    paintShape(ctx, "M-22 -13 H22 L15 -4 H-15Z", "#10152e");
    paintLine(ctx, light, 3.5, -13, -9, 13, -9);
    for (const x of [-25, 25]) paintDot(ctx, x, -5, 2, "#dae5ff");
    ctx.restore();
  }
  const bounce = 4 * Math.sin(time * 0.013);
  ctx.translate(0, high ? height - 42 + bounce : -36 - bounce);
  ctx.scale(1, high ? -1 : 1);
  paintShape(ctx, "M0 -23 L22 0 L0 23 L-22 0Z", "#121533", light, 2.5);
  paintShape(ctx, "M0 -14 L12 0 H5 V11 H-5 V0 H-12Z", light, null);
  ctx.restore();
}


function drawGong(o) {
  const age = o.openedAt == null ? 0 : state.elapsed - o.openedAt;
  const open = smoothStep(age / 340);
  const gate = o.x + o.w - 29;
  const y = groundY - gongHeight;
  const x = o.x + 32;
  const time = state.elapsed;
  ctx.save();
  ctx.translate(gate, groundY - 276 * open);
  // Lacquered portcullis, raised in one continuous stroke when the gong rings.
  const panel = ctx.createLinearGradient(-29, 0, 29, 0);
  panel.addColorStop(0, "#571435");
  panel.addColorStop(0.32, "#d64529");
  panel.addColorStop(0.5, "#9e1724");
  panel.addColorStop(1, "#451539");
  paintShape(ctx, "M-30 0 V-360 H30 V0Z", panel, "#38162f", 4);
  for (const side of [-1, 1]) {
    paintLine(ctx, "#f99049", 3, side * 25, 0, side * 25, -320);
    paintLine(ctx, "#431129", 2, side * 2, 0, side * 2, -320);
    for (let i = 28; i < 320; i += 29) {
      paintDot(ctx, side * 14, -i, 4.7, "#d98534", "#522638");
      paintDot(ctx, side * 14 - 1, -i - 1, 2.5, "#ffea8c");
    }
  }
  for (const py of [-288, -58, -9]) {
    ctx.save();
    ctx.translate(0, py);
    paintShape(ctx, "M-36 -8 H36 V8 H-36Z", "#833f2a", "#461d32", 3);
    paintLine(ctx, "#ffcb69", 3, -33, -6, 33, -6);
    for (const px of [-25, 25]) paintDot(ctx, px, 0, 3, "#f8ba59");
    ctx.restore();
  }
  ctx.translate(0, -gongHeight);
  ctx.rotate(Math.PI / 4);
  paintShape(ctx, "M-22 -22 H22 V22 H-22Z", "#692337", "#ffcc72", 3);
  paintShape(ctx, "M-15 -15 H15 V15 H-15Z", "#bb3025", "#f99c45");
  ctx.rotate(-Math.PI / 4);
  paintDot(ctx, 0, 0, 11, "#fbb94d", "#592538");
  paintShape(ctx, "M-4 -5 H4 V5 H-4Z", "#411934");
  ctx.restore();

  // A light travels from the rim to the lock.
  const progress = o.openedAt == null ? (time / 1240) % 1 : Math.min(1, age / 155);
  ctx.save();
  ctx.globalAlpha *= (1 - open);
  ctx.setLineDash([6, 8]);
  paintLine(ctx, "#ffdb73", 2.5, x, y, gate, y);
  ctx.setLineDash([]);
  ctx.shadowColor = "#ff872b";
  ctx.shadowBlur = 10;
  paintDot(ctx, x + (gate - x) * progress, y, o.openedAt == null ? 4 : 11, "#fffcba");
  ctx.restore();

  ctx.save();
  ctx.translate(x, y);
  if (o.openedAt != null) {
    for (let i = 0; i < 3; i++) {
      const t = (age - 90 * i) / 620;
      if (t < 0 || t > 1) continue;
      ctx.globalAlpha = 1 - t;
      ctx.beginPath();
      ctx.arc(0, 0, 39 + t * 104, 0, 2 * Math.PI);
      ctx.strokeStyle = "#ffe875";
      ctx.lineWidth = 7 - t * 5;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.translate(19 * Math.sin(age * 0.028) * Math.exp(-age / 350), 0);
  }
  const amber = ctx.createRadialGradient(-13, -13, 3, 0, 0, 42);
  amber.addColorStop(0, "#fffbc3");
  amber.addColorStop(0.45, "#ffbd48");
  amber.addColorStop(0.68, "#a74c19");
  amber.addColorStop(0.83, "#84392e");
  amber.addColorStop(1, "#ffdc72");
  for (const side of [-1, 1]) {
    paintLine(ctx, "#511733", 6, 17 * side, -38, 31 * side, -61);
    paintLine(ctx, "#ef4735", 3, 17 * side, -38, 31 * side, -61);
    paintLine(ctx, "#a02036", 4, 36 * side, -61, 47 * side, -28);
    paintDot(ctx, side * 44, -36, 4, "#ffdd53", "#a02036");
    paintLine(ctx, "#ff412c", 6, side * 45, -31, side * (48 + Math.sin(time / 180) * 4), -19);
  }
  paintShape(ctx, "M-49 -69 L-34 -64 H34 L49 -69 L44 -56 H-44Z", "#b02132", "#421937", 2.5);
  paintLine(ctx, "#ffd766", 2.3, -44, -65, -34, -62, 34, -62, 44, -65);
  paintDot(ctx, 0, 0, 43, "#6e2b23", "#46152b");
  paintDot(ctx, 0, 0, 40, amber, "#fff69e");
  for (let i = 0; i < 14; i++) {
    const angle = i * Math.PI / 7;
    paintDot(ctx, Math.sin(angle) * 31, Math.cos(angle) * 31, 2, "#ffec8d");
  }
  paintDot(ctx, 0, 0, 19, "#bd6523", "#ffed8b");
  paintDot(ctx, -1, -2, 14, o.openedAt == null ? "#ffde62" : "#78fff3");
  paintDot(ctx, -5, -7, 5, "#fffecc");
  ctx.restore();
}


function drawWindCorridor(o) {
  const time = state.elapsed;
  const span = o.w;
  const center = o.spacing * windCenter;
  ctx.save();
  ctx.translate(o.x, groundY);
  // Two bands of sand curl toward the sinkhole. Only the marked lip is lethal.
  const sand = ctx.createLinearGradient(0, -22, 0, 67);
  sand.addColorStop(0, "#ffc055");
  sand.addColorStop(0.25, "#fd8730");
  sand.addColorStop(0.65, "#883627");
  sand.addColorStop(1, "#401b38");
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, -15);
  for (let i = 1; i <= 30; i++) {
    const x = i * span / 30;
    ctx.lineTo(x, -15 + 4 * Math.sin(i - time * 0.012) + 3 * Math.cos(i * 1.77 + time * 0.02));
  }
  ctx.lineTo(span, 24);
  ctx.quadraticCurveTo(span / 2, 114, 0, 24);
  ctx.closePath();
  ctx.fillStyle = sand;
  ctx.strokeStyle = "#70212b";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fill();
  ctx.clip();
  for (let i = 0; i < 13; i++) {
    const t = (i / 13 + time * 0.00054) % 1;
    ctx.lineWidth = 4 - t * 2;
    ctx.strokeStyle = i % 2 ? "#ffe78e" : "#b44721";
    ctx.globalAlpha = 0.75 - t * 0.48;
    ctx.beginPath();
    ctx.ellipse(span / 2 + 12 * Math.sin(8 * t), -15 + 64 * t, span * 0.93 * (1 - t) + 5, 10 + 12 * (1 - t), 0.05 * Math.sin(t * 13), 0, 2 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
  for (const end of [0, span]) {
    ctx.save();
    ctx.translate(end, 0);
    if (end) ctx.scale(-1, 1);
    paintShape(ctx, "M-14 4 L-8 -51 H7 L14 4Z", "#a9492b", "#521a29");
    paintShape(ctx, "M-15 -33 L0 -38 L13 -33 L15 -22 L0 -27 L-16 -22Z", "#ffcf68");
    paintShape(ctx, "M-12 -49 L0 -65 L12 -49 L0 -39Z", "#ff5936");
    paintDot(ctx, 0, -51, 5, "#ffef92");
    ctx.restore();
  }
  // Rising eddies and a pair of revolving crescents show the second impulse.
  const age = o.windAt == null ? 0 : (state.elapsed - o.windAt) / 550;
  const lit = challengeCue(o) === "second";
  // The two blue edges are exactly the limits used by inWindColumn().
  ctx.save();
  ctx.translate(center, 0);
  ctx.scale(center / 80, 1);
  const column = ctx.createLinearGradient(0, -274, 0, -14);
  column.addColorStop(0, "#159bff00");
  column.addColorStop(0.45, lit ? "#00a7ff96" : "#007bff6a");
  column.addColorStop(1, "#0287ffcc");
  ctx.fillStyle = column;
  ctx.fillRect(-80, -274, 160, 257);
  for (const edge of [-80, 80]) {
    paintLine(ctx, lit ? "#9cffff" : "#51caff", lit ? 3 : 2, edge, -215, edge, -18);
  }
  paintLine(ctx, lit ? "white" : "#7beaff", 4, -80, -18, 80, -18);
  ctx.save();
  ctx.translate(0, -149);
  ctx.scale(0.61, 1);
  const glow = ctx.createRadialGradient(0, 0, 5, 0, 0, 148);
  glow.addColorStop(0, lit ? "#50fff69e" : "#39eee96e");
  glow.addColorStop(1, "#91ffcd00");
  ctx.fillStyle = glow;
  ctx.fillRect(-150, -150, 300, 300);
  ctx.restore();
  ctx.save();
  for (let i = 0; i < 19; i++) {
    const t = (i / 19 + time / 1020) % 1;
    const x = Math.sin(i * 23 + t * 5) * 65;
    const y = -18 - t * 218;
    ctx.globalAlpha = Math.sin(t * Math.PI);
    paintLine(ctx, "#caffdf", 3, x, y, x + 3, y - 8);
  }
  for (let i = 0; i < 5; i++) {
    const t = (time / 985 + i / 5) % 1;
    ctx.globalAlpha = Math.sin(t * Math.PI);
    ctx.beginPath();
    ctx.ellipse(0, -28 - t * 204, 23 + 51 * t, 8, 0.05, t * 8, t * 8 + 4);
    ctx.strokeStyle = "#8cfff2";
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
  ctx.translate(center, -190);
  ctx.globalAlpha *= 1 - Math.min(age, 1);
  const scale = (lit ? 1.18 : 1) + 0.72 * age;
  ctx.scale(scale, scale);
  ctx.shadowColor = "#3effff";
  ctx.shadowBlur = 9;
  for (const shift of [0, Math.PI]) {
    ctx.beginPath();
    const a = time / 274 + shift;
    ctx.arc(0, 0, 37, a, a + 2.7);
    ctx.strokeStyle = "#066279";
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.strokeStyle = "#72ffef";
    ctx.lineWidth = 5;
    ctx.stroke();
    paintDot(ctx, Math.cos(a) * 37, Math.sin(a) * 37, 5.4, "white");
  }
  ctx.shadowBlur = 0;
  for (const y of [-11, 5]) {
    const py = y + Math.sin(time * 0.014) * 4;
    paintLine(ctx, "#074564", 12, -15, py + 9, 0, py - 3, 15, py + 9);
    paintLine(ctx, lit ? "#fffcc8" : "#80ffed", 7, -15, py + 9, 0, py - 3, 15, py + 9);
  }
  ctx.restore();
}
