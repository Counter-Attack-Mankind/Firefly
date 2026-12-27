// Obstacles, scenery and route coins share a single scrolling coordinate system.
function courseEndX() {
  return Math.max(canvas.width, ...[obstacles, cliffs, roads, powerups, coins]
    .flatMap(items => items.map(item => item.x + (item.w ?? item.r))));
}

function addHighBridge(x, w) {
  const road = { x, w, height: forkHeight, fork: true };
  roads.push(road);
  // Separate objects so the common terrain scroll moves each exactly once.
  cliffs.push({ x, w, bridge: true });
  return road;
}

function bridgeJumpDue(road) {
  const frames = (road.x - player.x) / state.speed;
  return player.onGround && frames > 0 && frames <= 24;
}

function addTerrain() {
  if (cannonballs.length) return;
  const speed = state.speed;
  const x = Math.max(canvas.width + 410, courseEndX() + speed * 45);
  // Alternate suspended bridges, raised ground and short gaps.
  const kind = ["fork", "rise", "gap", "rise", "fork", "gap"][state.cliffCount++ % 6];
  if (kind === "gap") {
    const gap = { x, w: 110 + Math.random() * 52 };
    cliffs.push(gap);
    planTerrainJump(x, gap.w, 0, 0);
    return;
  }

  const fork = kind === "fork";
  const height = fork ? forkHeight : stepHeight;
  const width = Math.round(speed * ((fork ? 172 : 116) + Math.random() * 38));
  const road = fork ? addHighBridge(x, width) : { x: x + 108, w: width, height };
  if (!fork) roads.push(road);
  const end = road.x + width;
  if (fork) {
    // Only the suspended deck supports the player and its coin trail.
    const center = x + width * 0.54;
    const hurdle = { type: "block", x: center - 26, w: 52, h: 48, y: groundY - height - 47 };
    obstacles.push(hurdle);
    for (let i = 0; i < 5; i++) {
      const t = 3 + i * 4;
      placeRouteCoin(x + (t - 18) * speed, jumpCoinY(t, 0), true);
    }
    // Follow the hurdle jump without putting coins above the screen.
    for (let px = x + 52; px < end - 20; px += 48) {
      const t = (px - center) / speed + 19.5;
      const y = t > 0 && t < 39 ? jumpCoinY(t, height) : playerGroundY - height - 38;
      placeRouteCoin(px, Math.max(20, y), true);
    }
  } else {
    cliffs.push({ x, w: 108, from: 0, to: height });
    cliffs.push({ x: end, w: 132, from: height, to: 0 });
    planTerrainJump(x, 108, 0, height);
    for (let px = road.x + speed * 20; px < end - speed * 15; px += 60) {
      placeRouteCoin(px, playerGroundY - height - 38, true);
    }
    planTerrainJump(end, 132, height, 0);
  }
}

function jumpCoinY(t, height) {
  return playerGroundY - height + jumpPower * t + gravity * t * (t + 1) / 2 - 36;
}

function planTerrainJump(x, width, from, to) {
  // Put the apex slightly before an uphill landing and after a downhill takeoff.
  const center = x + width / 2 + Math.sign(from - to) * state.speed * 3;
  const last = to > from ? 32 : from > to ? 42 : 37;
  for (let i = 0; i < 7; i++) {
    const t = 2 + (last - 2) * i / 6;
    placeRouteCoin(center + (t - 19.5) * state.speed, jumpCoinY(t, from), true);
  }
}

function advanceTerrain(dx) {
  for (const items of [roads, cliffs]) {
    for (let i = items.length - 1; i >= 0; i--) {
      items[i].x -= dx;
      if (items[i].x + items[i].w < -40) items.splice(i, 1);
    }
  }
}

function roadAt(x) {
  return roads.find(r => x >= r.x && x < r.x + r.w);
}

function safeLandingY() {
  // Fill gaps only around a forced landing. Keep raised ground and its collision intact.
  for (let i = cliffs.length - 1; i >= 0; i--) {
    const c = cliffs[i];
    if (c.bridge) continue;
    if (c.x < player.x + 320 && c.x + c.w > player.x - 80) {
      cliffs.splice(i, 1);
      if (c.to && state.characterId === "ljw") {
        // Remain protected until the high ground is reached, even at the lowest speed.
        const crossMs = (c.x + c.w - player.x) / state.speed * 1000 / 60;
        state.ljwLandingInvincibleUntil = Math.max(state.ljwLandingInvincibleUntil, state.elapsed + crossMs + 50);
      }
    }
  }
  const road = roadAt(player.x);
  return playerGroundY - (road?.height ?? 0);
}

function resolveFloor(previousY, invincible) {
  const road = roadAt(player.x);
  const top = playerGroundY - (road?.height ?? 0);
  const high = road && (previousY <= top + 0.01 || invincible);
  // Bridges are one-way. The face of a raised landmass blocks a missed jump.
  if (road && !road.fork && !high) {
    if (!tryUseReviveFan()) triggerGameOver();
    return;
  }
  const floor = high ? top : playerGroundY;
  const solid = high || invincible || isSolidGroundAt(player.x);
  const landed = solid && player.vy >= 0 && previousY <= floor + 0.01 && player.y >= floor;
  if (landed || (invincible && solid && player.y >= floor)) {
    if (!player.onGround) {
      player.landRecover = 1;
      playTone(125, 80, "triangle", 0.05, 40);
    }
    player.y = floor;
    player.vy = 0;
    player.jumpsUsed = 0;
    player.onGround = true;
    return;
  }
  player.onGround = false;
  if (player.y > playerGroundY + 16 && !tryUseReviveFan()) triggerGameOver();
}
