// Scene props use the same local coordinates as their gameplay geometry.
const courseArt = (() => {
  const tau = Math.PI * 2;
  const ink = "#171733";
  const gold = "#ffdb83";
  const ice = "#7efffa";

  function box(x, y, w, h, color, radius = 0) {
    ctx.fillStyle = color;
    if (!radius) return ctx.fillRect(x, y, w, h);
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
  }

  function poly(color, ...points) {
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function oval(x, y, rx, ry, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, tau);
    ctx.fill();
  }

  function glow(x, y, r, color) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, color);
    light.addColorStop(1, color.slice(0, 7) + "00");
    box(x - r, y - r, r * 2, r * 2, light);
  }

  function bevel(x, y, w, h, colors, vertical = false) {
    const gradient = ctx.createLinearGradient(x, y, vertical ? x : x + w, vertical ? y + h : y);
    colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
    box(x, y, w, h, gradient);
  }

  function chevron(x, y, size, color, down = false) {
    const dy = down ? -size * 0.6 : size * 0.6;
    poly(color, x - size, y, x, y - dy, x + size, y, x + size, y + dy, x, y, x - size, y + dy);
  }

  function stripes(x, y, w, h) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    bevel(x, y, w, h, ["#fff9af", "#ffb427", "#ee622f"], true);
    for (let i = x - h; i < x + w; i += 16) {
      poly(ink, i, y + h, i + 8, y + h, i + 8 + h * 0.7, y, i + h * 0.7, y);
    }
    ctx.restore();
  }

  function barricade(w, h, tall) {
    const top = tall ? 25 : 10;
    for (const x of [8, w - 16]) {
      box(x, 7, 8, h - 7, ink, 3);
      box(x + 2, 9, 2, h - 11, "#adcbf2");
      box(x - 5, h - 7, 18, 7, "#13142d", 2);
      box(x - 3, h - 7, 14, 2, "#9da7cb");
      box(x - 2, 0, 12, 9, "#761e39", 4);
      const blinking = Math.sin(state.elapsed * 0.009 + x * 0.07) > 0;
      oval(x + 4, 4, 4, 3, blinking ? "#fff7ac" : "#ff6741");
      glow(x + 4, 4, blinking ? 20 : 10, "#ff6c2cdd");
    }
    if (tall) {
      box(15, 0, w - 30, 30, ink, 5);
      chevron(w / 2, 11, 9, "#fff5ac");
      chevron(w / 2, 19, 9, "#ff8339");
    }
    box(0, top, w, h - top - 10, ink, 4);
    stripes(3, top + 3, w - 6, h - top - 19);
    box(4, top + 2, w - 8, 2, "#fff6cb");
    box(5, h - 14, w - 10, 2, "#ff5146");
    for (const x of [5, w - 5]) oval(x, top + 6, 1.6, 1.6, "#fff");
  }

  function palaceSpikes(w, h) {
    for (let i = 0; i < 3; i++) {
      const x = w * (i + 0.5) / 3;
      const y = i === 1 ? 0 : h * 0.18;
      const r = w / 6;
      poly("#69203d", x, y, x + r, h - 15, x, h, x - r, h - 15);
      poly("#fff3b2", x, y, x - r + 1, h - 15, x, h - 10);
      poly("#d87939", x, y, x, h - 10, x + r - 1, h - 15);
    }
    box(-2, h - 14, w + 4, 14, "#491834", 2);
    bevel(0, h - 13, w, 10, [gold, "#be2b36", "#68122a"], true);
    for (let x = 6; x < w; x += 12) oval(x, h - 7, 2, 2, gold);
    box(-2, h - 3, w + 4, 2, gold);
  }

  function obelisk(w, h) {
    const m = w / 2;
    poly("#422142", m, 0, w - 5, 19, w, h, 0, h, 5, 19);
    poly("#ffcf78", m, 0, 5, 19, m, 24, w - 5, 19);
    poly("#b25b3b", m, 0, m, 24, w - 5, 19);
    poly("#704047", 7, 22, m, 26, m, h, 3, h);
    for (let y = 28; y < h - 16; y += 13) {
      poly(ice, m, y, m + 5, y + 5, m, y + 10, m - 5, y + 5);
      poly(ink, m, y + 2, m + 3, y + 5, m, y + 8, m - 3, y + 5);
    }
    box(2, h - 14, w - 4, 5, gold);
    box(-2, h - 10, w + 4, 10, "#502637", 2);
    box(0, h - 8, w, 3, "#d48247");
  }

  function hangingGate(w, h, scene) {
    const palace = scene === "maze";
    const city = scene === "city";
    const trim = city ? ice : gold;
    const body = city ? ["#1d2949", "#4d6386", "#263752"] :
      palace ? ["#721629", "#c53840", "#8e1830"] : ["#482840", "#9a5652", "#512c42"];
    box(0, 0, w, h, ink, 4);
    for (let x = 4; x < w - 4; x += 18) {
      bevel(x, 0, Math.min(17, w - 4 - x), h - 34, body);
    }
    for (let y = 25; y < h - 36; y += 56) {
      box(2, y, w - 4, 6, "#100e2766");
      box(2, y, w - 4, 2, trim);
      for (let x = 11; x < w - 4; x += 18) {
        if (palace) oval(x, y + 19, 3.4, 3.4, gold);
        else if (city) box(x - 4, y + 15, 8, 4, "#9cdeff66");
        else poly(gold, x, y + 11, x + 5, y + 20, x, y + 29, x - 5, y + 20);
      }
    }
    if (city) stripes(3, h - 38, w - 6, 10);
    else {
      box(2, h - 36, w - 4, 4, gold);
      for (let x = 5; x < w - 6; x += 10) box(x, h - 31, 7, 4, "#ff9751");
    }
    box(2, h - 4, w - 4, 3, trim);
    for (let x = w / 2 - 36; x <= w / 2 + 36; x += 36) {
      chevron(x, h - 15 + 2 * Math.sin(state.elapsed / 130), 10, trim, true);
    }
  }

  function pendulum(o) {
    const { angle, length } = swingPose(o);
    const lantern = o.type === "lanternSwing";
    ctx.translate(o.w / 2, 0);
    ctx.rotate(angle);
    box(-2, 0, 4, length, lantern ? "#751533" : ink);
    for (let y = 0; y < length - 22; y += 12) {
      if (lantern) box(-2, y, 4, 3, gold);
      else {
        box(-4, y, 8, 10, "#20243e", 4);
        box(-3, y + 1, 6, 8, "#8c9cb7", 3);
        box(-1, y + 2, 2, 6, "#161b38", 2);
      }
    }
    ctx.translate(0, length);
    if (lantern) {
      glow(0, 0, 58, "#ff7528ca");
      box(-13, -29, 26, 58, "#74223b", 4);
      oval(0, 0, 23, 24, "#aa152d");
      oval(0, 0, 18, 24, "#ff4229");
      oval(0, 0, 11, 24, "#ff8b38");
      for (const y of [-24, 21]) box(-15, y, 30, 4, gold, 2);
      for (const x of [-6, 0, 6]) box(x - 1, 28, 3, x ? 8 : 14, "#ffd359");
      ctx.textAlign = "center";
      ctx.font = "bold 20px serif";
      ctx.fillStyle = "#85152b";
      ctx.fillText("福", 0, 7);
      return;
    }
    ctx.rotate(state.elapsed * 0.0016);
    for (let i = 0; i < 10; i++) {
      ctx.rotate(tau / 10);
      poly(ink, -8, -18, -2, -32, 2, -32, 8, -18);
      poly("#d7ecff", -6, -19, 0, -31, 0, -19);
      poly("#677da2", 0, -19, 0, -31, 6, -19);
    }
    for (const [r, color] of [[24, ink], [21, "#8baad1"], [19, "#263455"], [13, ink], [10, "#ff492f"], [6, "#fffaba"]]) {
      oval(0, 0, r, r, color);
    }
    for (let i = 0; i < 6; i++) {
      ctx.rotate(tau / 6);
      oval(0, 16, 2, 2, "#bccce5");
    }
    glow(0, 0, 24, "#ff4c3388");
  }

  function obstacle(o) {
    if (o.x > canvas.width + 70 || o.x + o.w < -70 || o.type === "sandstorm") return;
    ctx.save();
    ctx.translate(o.x, o.y);
    const { w, h, type } = o;
    if (!isSlideRequiredObstacle(o)) oval(w / 2, h + 2, w * 0.62, 4, "#100b2555");
    if (type === "spikedMace" || type === "lanternSwing") pendulum(o);
    else if (type === "lowbar" || type === "palaceGate") hangingGate(w, h, o.sceneId || "maze");
    else if (type === "pillar") obelisk(w, h);
    else if (type === "spike") palaceSpikes(w, h);
    else barricade(w, h, type === "trafficGate");
    ctx.restore();
  }

  // Kenney New Platformer Pack 1.1 (CC0). Tiles are 64px with a 1px gutter.
  const sheet = new Image();
  sheet.src = "art/kenney-tiles.png";
  function tile(col, row, x, y, w, h = w) {
    if (!sheet.naturalWidth) return false;
    ctx.drawImage(sheet, col * 65, row * 65, 64, 64, x, y, w, h);
    return true;
  }

  function gap(c, scene) {
    const city = scene === "city";
    const tint = city ? ice : scene === "maze" ? "#ff745e" : gold;
    const y = groundY + 1;
    const t = state.elapsed / 1000;
    ctx.save();
    ctx.translate(Math.round(c.x), y);
    // Move the waterline and scroll the repeating texture in game time (also pauses).
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, Math.ceil(c.w), 72);
    ctx.clip();
    box(0, 0, c.w, 72, "#15132b");
    const col = city ? 4 : 15;
    const row = city ? 17 : 5;
    const offset = (t * 32) % 64;
    const level = 18 + Math.sin(t * 4) * 4;
    for (let i = -offset; i < c.w; i += 64) {
      tile(col, row, i, level, 64.5, 64);
    }
    bevel(0, 0, c.w, 72, ["#170e3211", "#1e102447", "#140d27b8"], true);
    ctx.restore();
    for (const side of [0, 1]) {
      const edge = side ? c.w : 0;
      const top = -(side ? c.to || 0 : c.from || 0);
      const x = edge + (side ? 7 : -7);
      box(edge - 2, top, 4, 72 - top, "#17152d");
      box(edge - 1, top, 2, 72 - top, tint);
      if (city) {
        tile(10, 7, x - 14, top - 21, 28);
      } else {
        tile(1 + Math.floor(t * 7 + side) % 2, 17, x - 16, top - 25, 32);
      }
      glow(x, top - 10, 19 + 3 * Math.sin(t * 8), tint + "99");
    }
    ctx.restore();
  }

  function road(r, scene) {
    const { x, w, height, fork } = r;
    if (x > canvas.width || x + w < 0) return;
    const tint = scene === "city" ? ice : scene === "maze" ? "#ffc96c" : "#ffdf9c";
    const y = groundY + 1 - height;
    ctx.save();
    ctx.translate(Math.round(x), y);
    const count = Math.round(w / 68);
    const size = w / count;
    const depth = fork ? 22 : height + 72;
    if (!sheet.naturalWidth) box(0, 0, w, depth, "#39354d");
    for (let i = 0; i < count; i++) {
      const px = Math.round(i * size);
      const width = Math.round((i + 1) * size) - px;
      const left = i === 0;
      const right = i === count - 1;
      if (x + px > canvas.width || x + px + width < 0) continue;
      const edge = left ? 1 : right ? 2 : 0;
      if (fork) {
        const col = scene === "desert" ? 4 : scene === "maze" ? 10 : 6;
        const row = scene === "desert" ? 13 : scene === "maze" ? 8 : 16;
        tile(col + (left ? -1 : right ? 3 : 0), row, px, 0, width, 25);
      } else if (scene === "desert") {
        tile(13 + edge, 12, px, 0, width, 74);
        tile(10 + edge, 12, px, 74, width, depth - 74);
      } else {
        tile(15 + edge, 15, px, 0, width, 74);
        tile(12 + edge, 15, px, 74, width, depth - 74);
      }
    }
    bevel(0, 0, w, depth, scene === "city" ? ["#27387159", "#111438b8"] :
      scene === "maze" ? ["#ac1a1b77", "#561a20cb"] : ["#dc5b1622", "#5a253398"], true);
    box(3, 1, w - 6, 3, tint);
    if (!fork) {
      for (const side of [0, 1]) {
        const edge = side ? w - 47 : 9;
        if (scene === "city") {
          for (let i = 0; i < 3; i++) tile(15, 1, edge, 19 + i * 36, 38);
          tile(12, 6, edge - 3, 93, 44);
        } else if (scene === "maze") {
          tile(15, 1, edge, 17, 36);
          tile(1 + Math.floor(state.elapsed / 140 + side) % 2, 17, edge - 8, 42, 52);
          glow(edge + 18, 57, 41, "#ffac426e");
        } else {
          tile(9, 6, edge - 10, 82, 62);
          tile(9, 6, edge + 23, 108, 33);
        }
      }
    }
    ctx.restore();
    if (!fork) return;
    for (const edge of [x, x + w]) {
      box(edge - 3, y - 4, 6, 25, ink, 3);
      box(edge - 2, y - 4, 4, 8, tint, 2);
      glow(edge, y, 15, tint + "99");
    }
    if (x > player.x - 70 && x < canvas.width - 75) {
      box(x - 64, y + 29, 128, 27, "#12162eea", 8);
      ctx.font = "bold 14px Microsoft YaHei";
      ctx.textAlign = "center";
      const due = bridgeJumpDue(r);
      ctx.fillStyle = due ? "#fff49a" : "#adffec";
      ctx.fillText(due ? "↑ 现在起跳" : "↑ 跳上高桥", x, y + 48);
      const arrowY = y + 94 + 4 * Math.sin(state.elapsed * 0.012);
      for (const dy of [0, 13]) {
        paintLine(ctx, "#15152c", 8, x - 15, arrowY + dy, x, arrowY - 12 + dy, x + 15, arrowY + dy);
        paintLine(ctx, ctx.fillStyle, 4, x - 15, arrowY + dy, x, arrowY - 12 + dy, x + 15, arrowY + dy);
      }
    }
  }

  return { obstacle, gap, road, tile };
})();
