// Each panorama is two seamless 960px strips. Paint the detail once per scene.
const horizons = {
  city: ["#25235f", "#ed7390", "#ffcf8a", "#a85c84", "#483969"],
  desert: ["#3c3770", "#ff895b", "#ffe5a6", "#dc754f", "#97404c"],
  maze: ["#352459", "#da5266", "#ffbf76", "#a84259", "#571e44"],
  dream: ["#1b1458", "#7951d6", "#65f8fb", "#6862cc", "#443992"]
};
const sceneStrips = new Map();
let fadeBackdrop;

function paintStrip(id, near) {
  const tile = document.createElement("canvas");
  tile.width = 960;
  tile.height = 420;
  const g = tile.getContext("2d");
  const ink = horizons[id][near ? 4 : 3];
  const rect = (x, y, w, h, color = ink) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  const shape = (color, ...points) => {
    g.fillStyle = color;
    g.beginPath();
    for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
    g.fill();
  };
  const step = id === "city" ? (near ? 80 : 48) : 192;
  const count = 960 / step;
  for (let i = -1; i <= count; i++) {
    const index = (i + count) % count;
    const seed = (index * 47 + (near ? 37 : 0)) % 83;
    const x = step * i;
    const y = (near ? 302 : 245) - seed;
    if (id === "city") {
      const w = step - 6;
      rect(x, y, w, 420 - y);
      rect(x + 7, y - 8, w * 0.54, 8);
      rect(x, y, w * 0.23, 420 - y, "#241c493d");
      rect(x + w - 2, y, 2, 420 - y, "#ffa39088");
      if (index % 3 === 1) {
        rect(x + 14, y - 48, 2, 44);
        rect(x + 13, y - 49, 4, 3, "#ffecac");
        rect(x + 8, y - 21, 13, 17);
      }
      for (let row = 0; row < 20; row++) {
        for (let col = 0; col < 5; col++) {
          if ((row * 13 + col * 7 + seed) % 11 < 5) continue;
          rect(x + 4 + col * w / 5, y + 7 + row * 10, w / 10, 3,
            near ? (index % 2 ? "#ffbc8e99" : "#99dbff77") : "#ffdead66");
        }
      }
    } else if (id === "desert") {
      shape(ink, x - 80, 420, x + 56, y, x + 112, y + 7, x + 210, 420);
      shape("#ffba724d", x + 56, y, x + 112, y + 7, x + 160, y + 101, x + 84, y + 64);
      if (near) {
        g.fillStyle = "#732c48";
        g.beginPath();
        g.ellipse(x + 96, 384, 163, 74, -0.1, 0, Math.PI * 2);
        g.fill();
      }
    } else if (id === "maze") {
      rect(x + 17, y, 158, 420 - y);
      for (let tier = 0; tier <= index % 3; tier++) {
        const h = y - tier * 33;
        rect(x + 42, h - 18, 108, 36);
        for (let j = 0; j < 6; j++) rect(x + 49 + 17 * j, h + 5, 9, 13, "#ffab608c");
        g.fillStyle = ink;
        g.beginPath();
        g.moveTo(x, h - 11);
        g.quadraticCurveTo(x + 42, h, x + 96, h - 39);
        g.quadraticCurveTo(x + 150, h, x + 192, h - 11);
        g.lineTo(x + 178, h + 3);
        g.lineTo(x + 14, h + 3);
        g.fill();
        rect(x + 14, h + 2, 164, 2, "#ffcb82");
        rect(x + 95, h - 47, 2, 12);
      }
    } else {
      shape(ink, x + 5, 420, x + 62, y - 65, x + 132, y + 20, x + 180, 420);
      shape("#9efff477", x + 62, y - 65, x + 88, y + 66, x + 132, y + 20);
    }
  }
  if (near && id === "city") {
    // Suspension bridge, with vertical cables following the same parabola.
    for (let x = 0; x < 960; x++) {
      const y = 287 - 133 * ((x % 480 - 240) / 240) ** 2;
      rect(x, y, 1, 4, "#30254d");
      if (x % 20 === 0) rect(x, y, 2, 304 - y, "#30254d");
      if (x % 480 === 0) {
        rect(x, 141, 12, 208, "#30254d");
        rect(x, 140, 12, 3, "#ff977b");
      }
    }
    rect(0, 303, 960, 9, "#30254d");
    rect(0, 302, 960, 2, "#ffb17a");
  }
  return tile;
}

function drawPanorama(scroll, id = getCurrentSceneTheme().id) {
  paintPanorama(ctx, scroll, id);
  const practice = state.tutorial;
  const fading = state.sceneTransitionPhase === "fade";
  if (!fading && (practice?.feedback !== "pass" || practice.nextScene === id || practice.timer > 500)) return;
  const next = fading ? sceneThemes[state.nextSceneIndex].id : practice.nextScene;
  const t = fading ? state.sceneTransitionTimer / sceneFadeMs : Math.min(1, 1 - practice.timer / 500);
  const blend = t * t * (3 - 2 * t);
  if (!fadeBackdrop) {
    const layer = document.createElement("canvas");
    layer.width = canvas.width;
    layer.height = canvas.height;
    fadeBackdrop = layer.getContext("2d");
  }
  paintPanorama(fadeBackdrop, scroll, next);
  ctx.save();
  ctx.globalAlpha = blend;
  ctx.drawImage(fadeBackdrop.canvas, 0, 0);
  ctx.restore();
  return { next, blend };
}

function paintPanorama(ctx, scroll, id) {
  if (!sceneStrips.has(id)) sceneStrips.set(id, [paintStrip(id, false), paintStrip(id, true)]);
  const strips = sceneStrips.get(id);
  ctx.save();
  const palette = horizons[id];
  const sky = ctx.createLinearGradient(0, 0, 0, 315);
  sky.addColorStop(0, palette[0]);
  sky.addColorStop(0.57, palette[1]);
  sky.addColorStop(1, palette[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 960, 420);
  ctx.fillStyle = "#fff4cc";
  for (const star of stars) {
    ctx.globalAlpha = 0.32 + 0.3 * Math.sin(scroll / 110 + star.tw);
    ctx.fillRect(star.x, star.y, star.r, star.r);
  }
  ctx.globalAlpha = 1;
  ctx.shadowColor = palette[2];
  ctx.shadowBlur = 48;
  ctx.beginPath();
  ctx.arc(693, 153, 64, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  for (let i = 0; i < 12; i++) {
    const x = (i * 337 + 1200 - scroll * 0.024 % 1200) % 1200 - 220;
    ctx.fillStyle = "#ffe4d53d";
    ctx.beginPath();
    ctx.ellipse(x, 70 + (i * 41) % 125, 39 + i * 6, 1 + i % 4, -0.04, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [index, layer] of strips.entries()) {
    if (index) paintScenery(ctx, id, scroll);
    const offset = Math.floor(scroll * (index ? 0.24 : 0.075)) % 960;
    ctx.drawImage(layer, -offset, 0);
    ctx.drawImage(layer, 960 - offset, 0);
  }
  ctx.fillStyle = "rgba(12, 15, 59," + state.dayTime * 0.46 + ")";
  ctx.fillRect(0, 0, 960, 420);
  ctx.restore();
}

let posePreview = null;

function previewAction(type) {
  const count = state.characterId === "csy" ? 3 : 2;
  posePreview = { type, count, start: performance.now() };
}

function drawCharacterPreview(time) {
  const g = document.getElementById("characterPreviewCanvas").getContext("2d");
  g.setTransform(2, 0, 0, 2, 0, 0);
  g.clearRect(0, 0, 260, 190);
  const elapsed = posePreview ? Math.max(0, time - posePreview.start) : 0;
  const sliding = posePreview?.type === "slide" && elapsed < 1050;
  const count = posePreview?.count || 0;
  const jump = posePreview?.type === "jump";
  // Keep the model at its normal scale. The preview fits the successive
  // impulses into the card and uses the same limb rig as a real jump.
  const step = Math.min(Math.floor(elapsed / 340), count - 1);
  const age = elapsed - step * 340;
  const airborne = jump && age < 660;
  const landing = jump && !airborne ? Math.max(0, 1 - (age - 660) / 180) : 0;
  const lift = airborne ? Math.sin(Math.PI * Math.min(1, elapsed / 660)) : 0;
  const tuck = airborne && step > 0 ? Math.sin(Math.PI * age / 660) : 0;
  const height = 13 * lift + tuck * 44;
  g.save();
  g.fillStyle = "#14133255";
  g.beginPath();
  g.ellipse(130, 175, 59 - height * 0.28, 6, 0, 0, Math.PI * 2);
  g.fill();
  g.translate(130, 174 - height);
  g.scale(1.2, 1.2);
  if (airborne && step > 0) drawAirBoost(g, state.characterId, age, step + 1);
  if (sliding) {
    g.lineCap = "round";
    for (let i = 0; i < 9; i++) {
      const x = -27 - ((i * 47 + elapsed / 3) % 72);
      const y = -1 - (i * 13 % 9);
      paintLine(g, "#ffcf66", 2, x, y, x - 7, y - 3);
    }
  }
  drawRunner(g, time * 0.012, airborne, sliding, landing, tuck, (age - 330) / 20,
    sliding ? Math.min(1, elapsed / 650) : jump && step < 2 ? 1 : 0,
    airborne && step === 2 ? age : Infinity);
  g.restore();
  if (!airborne && !sliding && !landing) posePreview = null;
}

function flashRunner(label, color = "#83ffdc", x = player.x, y = player.y) {
  if (label) {
    for (const f of state.flashes) {
      if (f.label) f.row = (f.row || 0) + 1;
    }
  }
  state.flashes.push({ label, color, x, y, start: state.elapsed });
}

function drawRunnerEffects() {
  ctx.save();
  if (player.onGround) {
    ctx.fillStyle = "#16123266";
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + 4, 36, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!player.onGround) {
    ctx.save();
    ctx.translate(player.x, player.jumpFromY);
    drawAirBoost(ctx, state.characterId, state.elapsed - state.lastJumpAt, player.jumpsUsed);
    ctx.restore();
  }
  for (let i = state.flashes.length - 1; i >= 0; i--) {
    const f = state.flashes[i];
    const age = (state.elapsed - f.start) / (f.label ? 950 : 320);
    if (age >= 1) {
      state.flashes.splice(i, 1);
      continue;
    }
    ctx.globalAlpha = 1 - age;
    ctx.fillStyle = f.color;
    for (let j = 0; j < 8; j++) {
      const angle = j * Math.PI / 4;
      ctx.fillRect(f.x + 34 * age * Math.cos(angle) - 18 * age, f.y + 30 * age * Math.sin(angle), 5, 3);
    }
    if (f.label && !(f.row > 1)) {
      ctx.font = "bold 20px Microsoft YaHei";
      ctx.textAlign = "center";
      ctx.strokeStyle = "#141338";
      ctx.lineWidth = 5;
      const y = (state.boss ? 166 : 112) + (f.row || 0) * 26 - age * 16;
      ctx.strokeText(f.label, 480, y);
      ctx.fillText(f.label, 480, y);
    }
  }
  ctx.restore();
}
