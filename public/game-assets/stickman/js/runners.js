// All outfits use the same ground anchor and gameplay hitbox. Measurements
// here are visual proportions in canvas pixels, not character abilities.
const runnerLooks = {
  lsj: {
    title: "霓虹信使", jacket: "#16b6ab", trim: "#84fff0", shade: "#136170",
    pants: "#313656", boots: "#11c6ac", gloves: "#efffff",
    waist: 10, chest: 13, leg: 11, arm: 9, hip: 39, back: 32, lean: 10,
    cadence: 1, stride: 27, stance: 0.29, lift: 22, bounce: 3, swing: 1.04, elbow: 1.45
  },
  pdh: {
    title: "重装工长", jacket: "#f59726", trim: "#ffe55f", shade: "#ad4a1d",
    pants: "#364965", boots: "#975438", gloves: "#f9ae33",
    waist: 14, chest: 18, leg: 15, arm: 13, hip: 36, back: 33, lean: 6,
    cadence: 1.07, stride: 22, stance: 0.34, lift: 14, bounce: 4, swing: 0.72, elbow: 1.33
  },
  js: {
    title: "鎏金绅士", jacket: "#8e45af", trim: "#ffda59", shade: "#482055",
    pants: "#42254f", boots: "#342542", gloves: "#fff6eb",
    waist: 9, chest: 12, leg: 10, arm: 9, hip: 40, back: 31, lean: 3,
    cadence: 0.96, stride: 22, stance: 0.26, lift: 30, bounce: 6, swing: 0.91, elbow: 1.04
  },
  wd: {
    title: "竹影行客", jacket: "#e0ece0", trim: "#80ffbc", shade: "#377675",
    pants: "#194b4f", boots: "#26324a", gloves: "#ffceaa",
    waist: 10, chest: 14, leg: 14, arm: 12, hip: 38, back: 32, lean: 12,
    cadence: 0.86, stride: 30, stance: 0.25, lift: 24, bounce: 2, swing: 1.02, elbow: 0.89
  },
  ljw: {
    title: "云端飞行员", jacket: "#477bea", trim: "#85ddff", shade: "#173a85",
    pants: "#243e78", boots: "#edeffa", gloves: "#c4eaff",
    waist: 10, chest: 14, leg: 11, arm: 10, hip: 39, back: 33, lean: 16,
    cadence: 0.93, stride: 26, stance: 0.23, lift: 25, bounce: 4, swing: 0.65, elbow: 0.62
  },
  csy: {
    title: "赤焰飞人", jacket: "#f53245", trim: "#ffac42", shade: "#98223b",
    pants: "#282b45", boots: "#ff5036", gloves: "#ffd4aa",
    waist: 9, chest: 14, leg: 11, arm: 9, hip: 41, back: 32, lean: 14,
    cadence: 1.14, stride: 28, stance: 0.25, lift: 33, bounce: 4, swing: 1.31, elbow: 1.64
  }
};

function runnerLegPose(look, cycle, side, hip, airborne, sliding, tuck, fall) {
  if (sliding) return side > 0
    ? { knee: [13, -12], foot: [39, -7], pitch: -0.47 }
    : { knee: [10, -34], foot: [30, -8], pitch: 0.06 };

  // Front contact, loaded stance, heel lift, knee drive and extension.
  const u = (cycle + (side > 0 ? 0 : 0.5)) % 1;
  const flight = Math.max(0, (u - look.stance) / (1 - look.stance));
  const support = 1 - 2 * Math.min(1, u / look.stance);
  const extension = -Math.cos(Math.PI * smoothStep(flight));
  const up = Math.sin(Math.PI * flight);
  const kick = up * (1.05 - 0.59 * Math.sin((flight - 0.37) * Math.PI));
  let x = look.stride * (flight ? extension : support);
  let y = -7 - look.lift * kick;
  let pitch = 0.97 * Math.sin(Math.PI * 1.4 * flight) * up;
  if (airborne) {
    x = side > 0 ? 14 - 5 * tuck + fall * 4 : -look.stride - 4 - 4 * tuck;
    y = side > 0 ? -21 - look.lift * 0.24 + 7 * fall + 15 * tuck : -15 + 9 * tuck;
    if (side > 0) y = Math.max(hip + 5, y);
    pitch = side > 0 ? -0.34 + fall * 0.35 : 0.76 - 0.52 * tuck;
  }
  // Soften the folded and extended poses. Without ankle clearance the knee
  // can flip direction as a high heel passes directly under the hips.
  if (!airborne && flight > 0) {
    const clearance = 4 + 8 * Math.exp(-((x / 18) ** 2));
    const delta = y - hip - clearance;
    y = hip + clearance + (delta + Math.hypot(delta, 3)) * 0.5;
  }
  // Two equal leg links. Bend toward the direction of travel.
  const dy = y - hip;
  const distance = Math.max(0.01, Math.hypot(x, dy));
  const segment = (look.hip + 5) * 0.5;
  const reserve = segment * segment - distance * distance * 0.25;
  const bend = Math.sqrt((reserve + Math.hypot(reserve, 32)) * 0.5) / distance;
  return {
    foot: [x, y], pitch,
    knee: [x / 2 + dy * bend, hip + dy / 2 - x * bend]
  };
}

function runnerArmPose(id, look, phase, side, shoulder, airborne, sliding, tuck) {
  if (sliding) return side > 0
    ? { elbow: [-13, -9], hand: [8, -14] }
    : { elbow: [-38, -13], hand: [-55, -5] };
  const [x, y] = shoulder;
  const pump = side * Math.cos(phase - 0.82);
  let angle = -0.55 - look.swing * pump;
  let flex = look.elbow + 0.23 * pump;
  if (id === "wd") {
    angle = side > 0 ? -1.32 + pump * 0.4 : 0.75 - 0.4 * pump;
    flex = side > 0 ? 0.26 : 1.01;
  } else if (id === "ljw") {
    angle = -1.27 - 0.53 * pump;
    flex = 0.28 + 0.18 * pump;
  } else if (id === "js") {
    angle = -0.46 - 1.07 * pump;
    flex += 0.53 * (1 - pump);
  } else if (id === "pdh") {
    flex += 0.25;
  }
  if (airborne) {
    angle = side > 0 ? 0.52 - 1.15 * tuck : -1.55 - 0.34 * tuck;
    flex = side > 0 ? 1.52 - 0.43 * tuck : 0.31 + 0.52 * tuck;
  }
  const elbow = [x + Math.sin(angle) * 17, y + Math.cos(angle) * 17];
  const hand = [elbow[0] + Math.sin(angle + flex) * 16, elbow[1] + Math.cos(angle + flex) * 16];
  return { elbow, hand };
}

function drawRunnerLeg(g, id, look, hip, pose, far) {
  const { knee, foot, pitch } = pose;
  const width = look.leg;
  const tint = far ? "#222340" : look.pants;
  const calf = id === "wd" ? (far ? "#649598" : "#d5e9de") : tint;
  paintLine(g, drawingInk, width + 3, 0, hip, ...knee, ...foot);
  paintLine(g, tint, width, 0, hip, ...knee);
  paintLine(g, calf, width - 2, ...knee, ...foot);
  if (id === "csy") {
    paintLine(g, far ? "#91223c" : look.jacket, width + 1, 0, hip, knee[0] * 0.6, hip + (knee[1] - hip) * 0.6);
    paintLine(g, far ? "#894552" : "#fff2eb", 2, -3, hip, knee[0] * 0.65 - 3, hip + (knee[1] - hip) * 0.65);
    paintLine(g, far ? "#7f8698" : "#ffeff0", width - 2, ...foot, foot[0] * 0.53 + knee[0] * 0.47, foot[1] * 0.53 + knee[1] * 0.47);
  } else if (!far) {
    paintLine(g, id === "js" ? "#c99bd8" : look.trim, 1.8, -2, hip, knee[0] - 3, knee[1]);
    if (id === "pdh" || id === "ljw") {
      paintDot(g, ...knee, width * 0.45, look.shade, drawingInk);
      paintLine(g, look.trim, 2, knee[0] - 2, knee[1], knee[0] + 2, knee[1] - 1);
    } else if (id === "wd") {
      for (const t of [0.22, 0.48, 0.74]) {
        const px = knee[0] + (foot[0] - knee[0]) * t, py = knee[1] + (foot[1] - knee[1]) * t;
        paintLine(g, look.shade, 2, px - 4, py, px + 4, py + 2);
      }
    } else {
      paintLine(g, id === "js" ? "#a475af" : look.shade, 2.1, knee[0] - 3, knee[1], foot[0] - 3, foot[1]);
    }
  }
  g.save();
  g.translate(...foot);
  g.rotate(pitch);
  drawRunnerShoe(g, id, look, far);
  g.restore();
}

function drawRunnerShoe(g, id, look, far) {
  const color = far ? look.shade : look.boots;
  const edge = far ? "#7788a9" : "#fff7df";
  if (id === "pdh") {
    paintShape(g, "M-7 -10 H5 L6 -3 L15 0 Q18 1 17 6 H-7Z", color);
    paintLine(g, look.trim, 2.4, -5, -5, 5, -5);
    paintLine(g, drawingInk, 3, -6, 6, 16, 6);
    for (const x of [-4, 4, 12]) paintLine(g, "#66503e", 1.6, x, 6, x + 2, 6);
  } else if (id === "js") {
    paintShape(g, "M-5 -4 H4 L9 0 Q20 0 17 4 L9 6 H-5Z", color);
    paintShape(g, "M-4 -5 H4 L7 1 L-2 3Z", edge, null);
    paintLine(g, look.trim, 1.6, 8, 0, 15, 1);
  } else if (id === "wd") {
    paintShape(g, "M-6 -3 Q2 2 7 0 L16 -3 Q18 5 9 6 H-6Z", color);
    paintLine(g, edge, 2, -5, 6, 10, 6, 16, 2);
  } else if (id === "ljw") {
    paintShape(g, "M-7 -9 H5 L6 -3 L15 1 L14 6 H-8Z", color);
    paintShape(g, "M-7 -6 L-13 -11 L-11 -1 L-5 3Z", "#ff7840");
    paintLine(g, look.jacket, 2, -4, -4, 3, -3, 6, 1);
    paintLine(g, look.trim, 2, -6, 6, 13, 6);
  } else {
    paintShape(g, "M-6 -4 L3 -6 L8 -1 Q19 -1 17 5 L7 6 H-6Z", color);
    paintLine(g, edge, 2.6, -6, 5, 8, 6, 16, 4);
    if (id === "csy") {
      paintShape(g, "M-5 2 L7 -4 L4 0 L12 -1 L1 4 L2 1Z", look.trim, null);
    } else {
      paintLine(g, edge, 1.6, -1, 1, 3, -2, 7, 1);
      paintLine(g, drawingInk, 2.1, -5, -4, -6, 1);
    }
  }
}

function drawRunnerArm(g, id, look, shoulder, pose, far) {
  const { elbow, hand } = pose;
  const outer = far ? look.shade : look.jacket;
  const width = look.arm;
  paintLine(g, drawingInk, width + 3, ...shoulder, ...elbow, ...hand);
  paintLine(g, outer, width, ...shoulder, ...elbow);
  const forearm = id === "csy" ? (far ? "#b37764" : "#ffc397") : id === "pdh" ? look.pants : outer;
  paintLine(g, forearm, width - 1.5, ...elbow, ...hand);
  if (id === "wd") {
    g.save();
    g.translate(...elbow);
    g.rotate(Math.atan2(hand[1] - elbow[1], hand[0] - elbow[0]));
    paintShape(g, "M-9 -5 L10 -8 L12 11 L-7 7 Z", outer);
    paintLine(g, look.shade, 3, 7, -6, 9, 9);
    g.restore();
  } else if (!far) {
    if (id === "pdh") {
      paintDot(g, ...shoulder, 8.5, "#446084", drawingInk);
      paintLine(g, "#c1e6ff", 2, shoulder[0] - 4, shoulder[1] - 2, shoulder[0] + 4, shoulder[1] - 2);
    }
    const fraction = id === "csy" ? 0.8 : 0.38;
    const a = elbow[0] + (hand[0] - elbow[0]) * fraction;
    const b = elbow[1] + (hand[1] - elbow[1]) * fraction;
    g.save();
    g.translate(a, b);
    g.rotate(Math.atan2(hand[1] - elbow[1], hand[0] - elbow[0]));
    paintLine(g, look.trim, 3.2, 0, -width * 0.36, 0, width * 0.36);
    g.restore();
  }
  paintDot(g, ...hand, id === "pdh" ? 5.8 : 4.3, far ? look.shade : look.gloves, drawingInk);
}

function drawRunnerGear(g, id, look, hip, shoulder, phase, slide) {
  const flap = Math.sin(phase * 2);
  g.save();
  g.translate(...shoulder);
  if (slide) g.scale(0.65, 0.46);
  if (id === "lsj" || id === "wd") {
    g.rotate(0.09 * flap);
    const cloth = id === "lsj" ? look.trim : "#ef4f38";
    paintShape(g, "M3 -1 Q-12 -7 -28 -1 T-55 -6 L-51 4 Q-41 11 -25 6 T4 7Z", cloth);
    paintLine(g, "#fff6cf", 1.4, -19, 0, -29, 3, -40, 2);
    if (id === "wd") {
      g.rotate(-0.22);
      paintShape(g, "M0 0 Q-19 -3 -49 4 L-41 9 Q-13 1 0 7Z", "#ad263c");
    }
  }
  if (id === "ljw") {
    g.translate(-12, 4);
    g.rotate(0.65 + 0.08 * flap);
    paintShape(g, "M-9 -5 Q0 -11 7 -4 L6 21 L-10 21Z", "#23335e");
    paintShape(g, "M-11 -2 L-3 -6 V19 H-11Z", "#fe6741");
    paintLine(g, look.trim, 3, -8, 16, 4, 16);
    const length = 10 + 5 * flap;
    paintLine(g, "#ff7232", 5, -5, 23, -6, 23 + length);
    paintLine(g, "#fffcaf", 2.7, -5, 22, -6, 19 + length);
  }
  g.restore();
  if ((id === "js" || id === "wd") && !slide) {
    g.save();
    g.translate(0, hip);
    g.rotate(0.18 * flap);
    if (id === "wd") {
      paintShape(g, "M-9 -10 Q-20 12 -49 15 Q-26 31 -5 20 L12 13 L8 -5Z", look.jacket);
      paintLine(g, look.shade, 3, -39, 18, -26, 22, -10, 19);
    } else {
      paintShape(g, "M-8 -7 Q-17 6 -35 14 L-22 16 L-28 23 Q-7 17 4 0Z", look.shade);
      paintLine(g, look.trim, 1.6, -17, 10, -27, 13);
    }
    g.restore();
  }
}

function drawRunnerCoat(g, id, look, hip, shoulder, slide) {
  const [x, y] = shoulder;
  const { waist: w, chest: c, jacket, trim, shade } = look;
  g.save();
  g.translate(0, hip);
  g.rotate(Math.atan2(y - hip, x) + Math.PI / 2);
  g.scale(slide ? 0.84 : 1, Math.hypot(x, y - hip) / 30);
  const fabric = g.createLinearGradient(-c, 0, c, 0);
  fabric.addColorStop(0, shade);
  fabric.addColorStop(0.6, jacket);
  fabric.addColorStop(1, jacket);
  g.beginPath();
  g.moveTo(-w, 3);
  g.quadraticCurveTo(-w, -9, -c, -25);
  g.quadraticCurveTo(-c, -36, 0, -34);
  g.quadraticCurveTo(c, -35, c, -26);
  g.lineTo(w, 3);
  g.quadraticCurveTo(0, 7, -w, 3);
  g.closePath();
  g.fillStyle = fabric;
  g.strokeStyle = drawingInk;
  g.lineWidth = 2.4;
  g.fill();
  g.stroke();
  if (id === "lsj") {
    paintShape(g, "M-7 -26 Q-18 -22 -20 -32 Q-11 -43 6 -32 L13 -28 L7 -21Z", trim);
    paintLine(g, drawingInk, 2.5, 6, -24, 6, 2);
    paintLine(g, "#effff7", 2.2, -7, -10, 1, -15, 4, -12);
    paintLine(g, shade, 4, -8, 0, 0, 2, 9, 0);
    paintLine(g, "#ffed7b", 2.5, 2, -23, 1, -18);
  } else if (id === "pdh") {
    paintShape(g, "M-6 -33 L0 -4 H14 L14 -31Z", "#314d77");
    paintLine(g, trim, 5, -10, -29, -4, -6);
    paintLine(g, trim, 5, 11, -30, 9, -7);
    paintLine(g, "#ffe6ac", 3, -13, -10, 13, -10);
    paintLine(g, "#233451", 6, -13, 0, 12, 0);
    paintShape(g, "M-13 -5 H-4 V5 H-13Z", "#915039");
    paintShape(g, "M3 -3 H10 V3 H3Z", trim);
    paintDot(g, 5, -20, 3, "#cdebff");
  } else if (id === "js") {
    paintShape(g, "M-6 -33 H11 L6 -10Z", "#fff2e1");
    paintShape(g, "M-10 -31 L-4 -23 L-7 -20 L5 -9 L-3 -32Z", "#b469cf");
    paintShape(g, "M-2 -31 L5 -28 L11 -32 L11 -24 L5 -27 L-2 -23Z", trim);
    paintLine(g, trim, 1.7, -9, -11, -5, -7, 1, -6, 5, -9);
    paintDot(g, 5, -9, 3, trim, shade);
    paintDot(g, 5, -1, 1.5, trim);
  } else if (id === "wd") {
    paintShape(g, "M-11 -31 L8 -7 H13 L-4 -33Z", shade, null);
    paintShape(g, "M11 -34 L-6 -9 L0 -5 L14 -28Z", "#185556", null);
    paintLine(g, trim, 2, 11, -29, -3, -9);
    paintLine(g, "#ad243c", 6, -10, -5, 12, -6);
    paintDot(g, 5, -6, 3, "#ffd963", shade);
  } else if (id === "ljw") {
    paintLine(g, "#f86b29", 5, -10, -29, 7, -7, 10, -30);
    paintLine(g, "#ffe89d", 2, -10, -29, 7, -7);
    paintLine(g, "#122751", 5, -9, 0, 10, 0);
    paintShape(g, "M1 -11 H11 V-3 H1Z", trim);
    paintLine(g, "#f5ebd4", 6, -13, -32, 0, -29, 12, -32);
  } else {
    paintLine(g, "#fff4e4", 2.7, -8, -29, 3, -23, 12, -30);
    paintLine(g, trim, 3.5, -10, -16, -5, 1);
    paintLine(g, "#fff6d9", 2.4, 1, -17, 7, -17, 4, -12, 7, -11, 6, -6, 0, -6);
    paintLine(g, drawingInk, 3.5, -9, 2, 8, 2);
  }
  g.restore();
}


function drawRunnerHat(g, id, look, phase) {
  const { trim, jacket, shade } = look;
  if (id === "lsj") {
    paintShape(g, "M-20 -13 Q-17 -31 2 -29 Q18 -28 21 -13 L17 -9 L-19 -5 L-37 -7 Q-39 -12 -20 -13Z", jacket);
    paintShape(g, "M-21 -12 L-34 -8 L-20 -7 L16 -11 L21 -14Z", shade, null);
    paintLine(g, trim, 2.3, -19, -15, -16, -21, -9, -26);
    paintShape(g, "M-4 -25 L6 -25 L1 -20 H6 L-5 -13 L-2 -19 H-8Z", "#ffef83", null);
    paintDot(g, 0, -29, 2.1, trim, drawingInk);
  } else if (id === "pdh") {
    paintShape(g, "M-23 -6 V-11 Q-22 -28 -3 -28 Q17 -30 22 -12 L29 -10 L28 -6 L-21 -3Z", "#ffae28");
    paintShape(g, "M-8 -13 Q-9 -22 -4 -30 L5 -30 L3 -13Z", trim, "#c76a21");
    paintLine(g, "#fff3a9", 2.6, -19, -14, -16, -20, -11, -23);
    paintLine(g, "#a5511c", 2.3, -20, -8, 20, -12);
    paintDot(g, 8, -15, 7, "#425880", drawingInk);
    paintDot(g, 8, -15, 4.6, "#fffec9");
    paintDot(g, 9, -16, 2.8, "#ffffff");
  } else if (id === "js") {
    g.rotate(-0.12);
    paintShape(g, "M-17 -11 L-23 -36 Q-2 -42 18 -37 L15 -10Z", shade);
    paintShape(g, "M-20 -34 L-13 -35 L-10 -16 H-16Z", jacket, null);
    paintShape(g, "M-17 -20 Q-3 -16 16 -20 V-10 H-16Z", trim);
    paintShape(g, "M-29 -13 Q-15 -10 26 -13 Q24 -3 -13 -6 Q-27 -7 -29 -13Z", jacket);
    paintDot(g, 7, -17, 6, "#ffad2f", drawingInk);
    paintDot(g, 7, -17, 4, trim);
    paintLine(g, "#fffddd", 2, 7, -19, 7, -15);
  } else if (id === "wd") {
    g.save();
    g.translate(-24, -10);
    g.rotate(0.19 * Math.cos(phase));
    paintLine(g, "#ae2834", 2, 0, 0, -5, 11, -14, 20);
    paintDot(g, -6, 12, 2.7, "#ffd35a", drawingInk);
    paintLine(g, "#ff4d37", 3, -8, 14, -14, 20);
    g.restore();
    paintShape(g, "M-36 -9 Q-20 -17 -2 -34 Q14 -21 34 -11 Q-2 -2 -36 -9Z", "#ecac50");
    paintShape(g, "M-31 -9 L-2 -32 L-14 -11 L0 -30 L7 -11 L2 -29 L21 -12Z", "#ffe890", null);
    paintLine(g, "#a96230", 1.5, -19, -18, -6, -16, 16, -19);
    paintLine(g, "#b8352a", 2.4, -30, -10, -7, -9, 16, -11, 29, -12);
    paintDot(g, -2, -33, 3.3, "#ff6749", drawingInk);
  } else if (id === "ljw") {
    paintShape(g, "M-24 4 L-24 -12 Q-15 -35 9 -29 Q25 -24 23 -5 L19 -4 Q11 -22 -15 -9 L-17 5Z", jacket);
    paintShape(g, "M-7 -28 Q-14 -25 -16 -15 H-9 L-2 -29Z", "#fffaff", null);
    paintLine(g, drawingInk, 5, -22, -14, 20, -18);
    for (const x of [-10, 9]) {
      paintDot(g, x, -17, 9.3, "#f4e8cd", drawingInk);
      paintDot(g, x, -17, 6.8, "#19508c", drawingInk);
      paintLine(g, trim, 3, x - 4, -17, x - 1, -21, x + 2, -21);
    }
    paintDot(g, -20, 0, 6.8, "#f5f0dc", drawingInk);
    paintDot(g, -20, 0, 4, shade);
  } else {
    g.save();
    g.translate(-17, -11);
    g.rotate(0.16 * Math.sin(phase * 2));
    paintShape(g, "M0 -3 Q-13 5 -30 -8 L-26 1 L-30 4 Q-11 11 2 0Z", jacket);
    paintShape(g, "M0 1 L-25 11 L-18 14 L2 5Z", "#fff4db");
    g.restore();
    paintShape(g, "M-22 -16 Q2 -25 20 -20 L22 -12 L-21 -7Z", "#fff4e7");
    paintShape(g, "M-21 -13 Q3 -21 31 -17 L37 -13 Q22 -14 16 -10 L-20 -7Z", jacket);
    paintShape(g, "M-8 -15 L2 -16 L-2 -13 L5 -14 L-5 -9 L-3 -12 L-9 -12Z", trim, null);
  }
}

function drawRunnerPortrait(g, character, phase) {
  const portrait = headImages[character.id];
  const crop = character.headCrop;
  const size = player.headSize * crop.scale;
  if (portrait.complete && portrait.naturalWidth) {
    g.drawImage(portrait, -size / 2, -size / 2 + crop.offsetY, size, size);
  } else {
    // A slow first load or a missing file still has a face under the hat.
    paintDot(g, 0, 0, 19, "#ffcd9e", drawingInk);
    for (const x of [-5, 9]) paintDot(g, x, 1, 1.8, drawingInk);
    paintLine(g, "#993843", 1.6, -2, 8, 2, 10, 7, 8);
  }
  drawRunnerHat(g, character.id, runnerLooks[character.id], phase);
}

// Red wakes follow the heels. Tilting the same stream down on the third
// impulse makes the release visible even after the charge meter empties.
function drawCsyFlame(g, leg, phase, charge, burstAge, sliding) {
  const burst = Math.max(0, 1 - burstAge / 420);
  const power = Math.max(sliding || charge >= 1 ? charge : 0, burst);
  if (power <= 0) return;
  const wave = Math.sin(phase * 1.6);
  const length = (sliding ? 112 : 80) * (0.32 + 0.68 * power) + wave * 8 + burst * 34;
  g.save();
  g.translate(sliding ? -29 : leg.foot[0] - 4, leg.foot[1] + 1);
  g.rotate((sliding ? 0.06 : 0.24) - 1.43 * burst);
  g.globalAlpha *= Math.min(1, power * 1.45);
  const glow = g.createRadialGradient(-18, 0, 3, -18, 0, 50);
  glow.addColorStop(0, "#ff9f24be");
  glow.addColorStop(0.4, "#ff251e80");
  glow.addColorStop(1, "#ff093200");
  g.fillStyle = glow;
  g.fillRect(-68, -50, 100, 100);
  const fire = g.createLinearGradient(-length, 0, 0, 0);
  fire.addColorStop(0, "#fe07342b");
  fire.addColorStop(0.34, "#fc0034");
  fire.addColorStop(0.74, "#ff3c0a");
  fire.addColorStop(1, "#ffbd28");
  for (let i = 0; i < 3; i++) {
    const reach = length * [1, 0.73, 0.43][i];
    const h = (7 + power * 6) * (1 - i * 0.29);
    const curl = (Math.sin(phase * 1.9 + i * 0.8) - 0.72) * h;
    g.fillStyle = i === 0 ? fire : i === 1 ? "#ff8b13" : "#fff6a6";
    g.beginPath();
    g.moveTo(3, 2);
    g.bezierCurveTo(-7, -h * 1.6, -reach * 0.29, -h / 3, -reach * 0.58, -h * 1.5);
    g.quadraticCurveTo(-reach * 0.48, -h * 0.47, -reach * 0.32, -h * 0.26);
    g.bezierCurveTo(-reach * 0.61, curl - 8, -reach * 0.67, curl + 8, -reach, curl);
    g.bezierCurveTo(-reach * 0.72, curl + h, -reach * 0.42, 0, -reach * 0.6, h * 0.75);
    g.quadraticCurveTo(-reach * 0.38, h * 0.4, -reach * 0.32, h * 0.22);
    g.quadraticCurveTo(-9, h, 3, 2);
    g.fill();
  }
  for (let i = 0; i < 9; i++) {
    const t = (i * 0.376 + phase * 0.17) % 1;
    const x = -t * (length + 34);
    const y = -(8 + (i * 13 % 29)) * t + 6 * Math.sin(i + phase);
    paintLine(g, i % 2 ? "#ff522a" : "#ffdb68", 2.4 - 2 * t, x, y, x - 8 * (1 - t), y - 2);
  }
  g.restore();
}

// Start at the feet and leave the transform at the head for equipped effects.
function drawRunner(g, phase, airborne, sliding, landing, tuck = 0, velocity = player.vy,
    charge = state.secretCharge / csySlideChargeMax, burstAge = player.jumpsUsed === 3 ? state.elapsed - state.lastJumpAt : Infinity) {
  const character = getCurrentCharacterConfig();
  const id = character.id;
  const look = runnerLooks[id];
  phase *= look.cadence;
  const cycle = phase / (2 * Math.PI) % 1;
  const fall = airborne ? Math.tanh(velocity / 7) : 0;
  const bob = airborne ? 0 : Math.sin(phase * 2) * look.bounce + landing * 6;
  const hip = sliding ? -12 : -look.hip + bob + 19 * tuck;
  const lean = airborne ? 6 + 19 * tuck : look.lean;
  const shoulder = sliding ? [-23, -22] : [lean, hip - Math.sqrt(look.back ** 2 - lean ** 2)];
  g.lineCap = g.lineJoin = "round";
  drawRunnerGear(g, id, look, hip, shoulder, phase, sliding);
  const legs = [-1, 1].map(side => runnerLegPose(look, cycle, side, hip, airborne, sliding, tuck, fall));
  if (id === "csy") {
    drawCsyFlame(g, legs[0], phase, charge, burstAge, sliding);
    if (!sliding) drawCsyFlame(g, legs[1], phase + Math.PI, charge, burstAge, false);
  }
  for (const side of [-1, 1]) {
    const leg = legs[side < 0 ? 0 : 1];
    const arm = runnerArmPose(id, look, phase, side, shoulder, airborne, sliding, tuck);
    drawRunnerLeg(g, id, look, hip, leg, side < 0);
    if (side > 0) drawRunnerCoat(g, id, look, hip, shoulder, sliding);
    drawRunnerArm(g, id, look, shoulder, arm, side < 0);
  }
  g.translate(sliding ? -33 : shoulder[0] + 2 + 5 * tuck, sliding ? -26 : shoulder[1] - 21 + 12 * tuck);
  g.rotate(sliding ? -0.3 : 0.035 + Math.sin(phase) * 0.046 + tuck * 0.36);
  drawRunnerPortrait(g, character, phase);
}

// Flying uses the same fitted jacket, boots and portrait as the running pose.
// Pose the limbs in the direction of thrust and let the trailing leg drift.
function drawFlightPose(g, time) {
  const look = runnerLooks.ljw;
  const phase = time * 0.008;
  const kick = Math.sin(phase);
  const shoulder = [31, -6];
  g.save();
  g.translate(-17, 5);
  g.rotate(kick * 0.04);
  g.lineJoin = g.lineCap = "round";
  drawRunnerLeg(g, "ljw", look, 0, {
    knee: [-22, 3 - 4 * kick], foot: [-44, 10 - 6 * kick], pitch: 1.27
  }, true);
  drawRunnerArm(g, "ljw", look, shoulder, {
    elbow: [16, 7], hand: [5, 13 + 2 * kick]
  }, true);

  // Exhaust narrows and lengthens as the two nozzles pulse.
  g.save();
  g.translate(-8, -16);
  g.rotate(-0.19);
  const pulse = 1 + Math.sin(phase * 5.6) * 0.12;
  g.scale(pulse, 2 - pulse);
  g.shadowColor = "#57efff";
  g.shadowBlur = 10;
  paintShape(g, "M0 -8 Q-21 -8 -72 0 Q-29 1 0 9Z", "#237bff", null);
  paintShape(g, "M0 -5 L-53 0 L0 6Z", "#40faff", null);
  paintShape(g, "M0 -4 L-31 0 L0 3Z", "white", null);
  g.restore();
  g.save();
  g.translate(7, -16);
  g.rotate(-0.19);
  paintShape(g, "M-16 -7 L7 -11 L22 -6 V6 L-16 8Z", "#284487");
  paintShape(g, "M-10 -6 L-21 -21 L0 -17 L11 -8Z", "#fc673e");
  paintLine(g, "#fff1ad", 2.5, -12, -16, 0, -13);
  paintLine(g, "#d3e9ff", 4, -4, -4, 8, -5);
  paintLine(g, "#81eaff", 3, -15, -6, -15, 6);
  g.restore();

  drawRunnerLeg(g, "ljw", look, 0, {
    knee: [-5, 18 - 4 * kick], foot: [-28, 21 - kick], pitch: 1.1 + 0.15 * kick
  }, false);
  drawRunnerCoat(g, "ljw", look, 0, shoulder, false);
  drawRunnerArm(g, "ljw", look, shoulder, {
    elbow: [51, -2], hand: [77, -5 + 2 * kick]
  }, false);
  g.translate(49, -28);
  g.rotate(-0.09 - 0.06 * kick);
  drawRunnerPortrait(g, getCurrentCharacterConfig(), phase);
  g.restore();
}

// Draw the takeoff accent in local coordinates without changing jump physics.
function drawAirBoost(g, id, age, jumps) {
  if (jumps < 2 || age < 0 || age >= 300) return;
  const t = age / 300;
  const look = runnerLooks[id];
  g.save();
  g.globalAlpha *= (1 - t) ** 1.5;
  g.translate(-5 - 32 * t, 5 + 56 * t);
  g.lineCap = "round";
  const r = 16 + 36 * t;
  g.strokeStyle = look.trim;
  g.lineWidth = 3.5;
  g.beginPath();
  g.ellipse(0, 0, r, r * 0.28, -0.12, 0, 2 * Math.PI);
  g.stroke();
  for (let i = -3; i <= 3; i++) {
    g.save();
    g.translate(i * (7 + 17 * t), 2 + r * Math.sin(i * 3.5) * 0.35);
    g.rotate(i * 0.45 + t * 2);
    if (id === "wd") {
      paintShape(g, "M0 0 Q-8 -9 3 -13 Q6 -5 0 0Z", "#98ff96", null);
    } else if (id === "js") {
      paintDot(g, 0, 0, 5, "#ffbb2c", "#fff69e");
      paintLine(g, "#fff8d0", 2, 0, -2, 0, 2);
    } else if (id === "pdh") {
      paintShape(g, "M-4 -4 H4 V4 H-4Z", look.trim, null);
    } else if (id === "csy" && jumps === 3) {
      paintShape(g, "M-3 0 L0 -33 L5 -2 L0 13Z", "#ff5542", "#ffe38c");
    } else {
      paintLine(g, i % 2 ? look.trim : "#fff6e2", 3, 0, -10, 0, 2);
    }
    g.restore();
  }
  g.restore();
}
