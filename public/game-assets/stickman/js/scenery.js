// A middle layer between the skyline and the course. Simulation time freezes
// on pause and rewinds with the rest of the lesson.
function paintScenery(g, id, scroll) {
  const t = state.elapsed / 1000;
  g.save();
  if (state.boss) g.globalAlpha *= 1 - 0.72 * state.boss.approach;
  g.lineCap = "round";
  g.lineJoin = "round";
  if (id === "city") {
    const flight = (t + 0.7) % 12;
    g.translate(1080 - 148 * flight, 161 - 8 * flight);
    g.rotate(0.055);
    const haze = g.createLinearGradient(20, 0, 158, 0);
    haze.addColorStop(0, "#fff5d68c");
    haze.addColorStop(1, "#fff5d600");
    for (const y of [-4, 4]) paintLine(g, haze, 1.5, 24, y, 158, y);
    paintShape(g, "M-48 0 Q-41 -7 -33 -7 L-11 -7 L16 -28 L23 -28 L9 -6 L33 -4 L43 -14 L48 -14 L44 -1 L49 2 L7 5 L23 25 L16 25 L-12 5 L-35 4 Q-47 4 -48 0", "#16172a", null);
    paintLine(g, "#ffa999", 1.7, -40, -3, -34, -4);
    if (t % 1.2 < 0.14) paintDot(g, 19, 24, 2.2, "#ff5632");
  } else if (id === "desert") {
    // Ride a particular near dune, including its wrap around the panorama.
    const x = 657 - Math.floor(scroll * 0.24) % 960;
    const phase = t % 1.35 / 1.35;
    const lift = Math.max(0, Math.sin(phase * Math.PI * 1.35));
    for (const pos of [x, x + 960]) {
      if (pos < -50 || pos > 1010) continue;
      g.save();
      g.translate(pos, 302 - (3 * 47 + 37) % 83 - 51 * lift + 9);
      g.rotate(-0.13 + lift * 0.27);
      const cloth = "#ffe1ab", shade = "#813749";
      for (const s of [-1, 1]) {
        paintLine(g, shade, 7, s * 4, -12, s * (5 + 7 * lift), -2 - lift * 4);
        paintLine(g, cloth, 4, s * 4, -12, s * (5 + 7 * lift), -2 - lift * 4);
        const arm = [s * 7, -24, s * 15, -19 - lift * 10, s * 19, -24 - lift * 14];
        paintLine(g, shade, 6, ...arm);
        paintLine(g, cloth, 3, ...arm);
      }
      paintLine(g, cloth, 3, 7, -36, 17, -34 + 3 * Math.sin(t * 11), 29, -38 + 4 * Math.cos(t * 11));
      paintShape(g, "M-8 -29 L8 -29 L7 -10 L-7 -10 Z", cloth, shade, 2);
      paintDot(g, 0, -36, 11, cloth, shade);
      paintLine(g, "#492238", 6, -9, -36, 7, -35);
      for (const s of [-1, 1]) paintDot(g, s * 4 - 1, -35, 1.8, "#ffae30");
      for (const y of [-43, -30, -22, -17]) paintLine(g, "#c58063", 1.6, -6, y, 6, y + 3);
      g.restore();
    }
  } else if (id === "maze") {
    const x = 1040 - ((t + 1) % 15) * 99;
    for (let i = 0; i < 4; i++) {
      const flap = Math.sin(4.5 * t - i * 1.8);
      g.save();
      g.translate(x + i * 67, 114 + [0, -25, 21, -6][i] + 4 * flap);
      const size = 1 - i * 0.11;
      g.scale(size, size);
      paintLine(g, "#482243", 1.6, -2, 0, 31, 5, 36, 4);
      paintLine(g, "#fff0ce", 3, 5, 1, -15, 0, -23, -5);
      paintLine(g, "#442042", 1.7, -24, -5, -34, -4);
      paintDot(g, -23, -6, 2.3, "#b32a33");
      for (const side of [-1, 1]) {
        g.save();
        g.scale(side * 0.66, (side === 1 ? 0.2 : -0.2) + 0.9 * flap);
        paintShape(g, "M-4 1 Q-5 -22 31 -30 Q16 -15 11 1 Z", "#fff0d8", null);
        paintShape(g, "M13 -24 L34 -31 L24 -16 L25 -21 L15 -13 Z", "#3a2144", null);
        g.restore();
      }
      g.restore();
    }
  } else if (id === "dream") {
    for (let i = 0; i < 5; i++) {
      const u = (t * 0.21 + i * 0.63) % 1;
      const x = 1050 - u * 1240;
      const y = 18 + 31 * i + u * 105;
      const streak = g.createLinearGradient(x, y, x + 92, y - 19);
      streak.addColorStop(0, "#dcfffe");
      streak.addColorStop(1, "#88fffb00");
      paintLine(g, streak, 2, x, y, x + 92, y - 19);
      paintDot(g, x, y, 2, "#edffff");
    }
  }
  g.restore();
}
