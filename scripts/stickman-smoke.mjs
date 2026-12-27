// Run with node scripts/stickman-smoke.mjs. No browser or network required.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";

const base = new URL("../public/game-assets/stickman/", import.meta.url);
const html = readFileSync(new URL("index.html", base), "utf8");
const noop = () => {};
const game = createContext({
	document: {
		body: { classList: { toggle: noop } },
		getElementById: () => ({ height: 420, width: 960, getContext: noop }),
	},
	Audio: class { pause() {} },
	Image: class {},
	Path2D: class {},
	voices: new Set(),
	performance,
	loadHighScore: () => 0,
});

// Keep the shipped physics, obstacle generator, hit boxes and action code.
// The harness replaces only page, storage, rendering and audio dependencies.
for (const name of [
	"saveHighScore", "updateScore", "updateSecretProgressBar", "flashRunner",
	"playTone", "playCoinSound", "playJumpSound", "playShieldBreakSound",
	"playShieldPickupSound", "playBgm", "stopBgm", "playLoseAudio",
	"playCannonWarningSound", "playGameOverSound", "playChaseEffect",
	"playDrumHit", "setBossAudio", "playShieldAudio", "playSkillAudio",
]) game[name] = noop;
const scripts = [...html.matchAll(/<script src="\.\/js\/([\w-]+)\.js/g)];
for (const [, name] of scripts) {
	const source = readFileSync(new URL("js/" + name + ".js", base), "utf8");
	if (["storage", "audio", "app", "developer", "leaderboard", "pause", "render", "skyline",
		"course-art", "nian-art", "worm-art", "challenge-art"].includes(name)) continue;
	runInContext(source, game, { filename: name + ".js" });
}
const {
	state, player, lessons, obstacles, cliffs, roads, cannonballs, runnerLooks, sceneThemes,
} = runInContext(`
	let seed = 913;
	Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
	function getCurrentSceneTheme() { return sceneThemes[state.sceneIndex]; }
	function getCurrentCharacterConfig() { return characterConfigs[state.characterId]; }
	function returnToMainMenu() { state.running = false; state.tutorial = null; }
	({ state, player, lessons, obstacles, cliffs, roads, cannonballs, runnerLooks, sceneThemes })
`, game);
const step = () => game.update(1000 / 60);
const sceneIndex = (id) => sceneThemes.findIndex((s) => s.id === id);
function reset(scene = "city", speed = 6.6) {
	game.resetGame();
	state.sceneIndex = sceneIndex(scene);
	state.nextSceneIndex = game.pickNextSceneIndex(state.sceneIndex);
	state.speed = speed;
	state.obstacleInterval = Infinity;
}

function respond(cue, slide = false) {
	if (cue === "plunge") {
		// A short tap can start and end between consecutive frames.
		game.queuePlunge();
	} else if (slide || cue === "slide") {
		state.downPressed = true;
	} else {
		state.downPressed = false;
		game.jump();
	}
}

for (const [id, look] of Object.entries(runnerLooks)) {
	state.characterId = id;
	reset();
	game.startLesson(0);
	const completed = new Set();
	for (let i = 0; state.tutorial && i < 12000; i++) {
		const practice = state.tutorial;
		const cue = game.lessonCue();
		if (practice.lesson.boss) assert.equal(game.lessonRate(16), 1);
		if (!practice.feedback && cue) respond(cue, practice.lesson.slide);
		const scroll = state.scroll;
		const moving = practice.feedback === "pass";
		step();
		assert.notEqual(practice.feedback, "retry", id + " " + practice.lesson.name);
		if (practice.feedback === "pass") completed.add(practice.index);
		if (moving && state.tutorial) assert.ok(state.scroll > scroll, "lesson handoff stalled");
	}
	assert.equal(completed.size, lessons.length);
	assert.equal(state.tutorial, null);
	assert.equal(state.score, 0);

	// A fully folded knee or ankle must not flip to the other side of the hip.
	let previous;
	for (let i = 0; i <= 400; i++) {
		const u = i / 400;
		const hip = -look.hip + Math.sin(u * 4 * Math.PI) * look.bounce;
		const pose = game.runnerLegPose(look, u, 1, hip, false, false, 0, 0);
		if (previous) assert.ok(Math.hypot(pose.knee[0] - previous[0], pose.knee[1] - previous[1]) < 1.5, id);
		previous = pose.knee;
	}
	reset();
	previous = null;
	for (let i = 0; i < 90; i++) {
		if (i === 0 || i === 20) game.jump();
		step();
		if (player.onGround) break;
		const tuck = Math.min(1, Math.max(0, (200 - player.y) / 68));
		const pose = game.runnerLegPose(look, 0, 1, -look.hip + 19 * tuck,
			true, false, tuck, Math.tanh(player.vy / 7));
		if (previous) assert.ok(Math.hypot(pose.knee[0] - previous[0], pose.knee[1] - previous[1]) < 9, id);
		previous = pose.knee;
	}
}
console.log(Object.keys(runnerLooks).length, "runners passed all", lessons.length, "lessons and pose checks");

// Fast first inputs followed by slower second inputs (and the reverse) should
// work. Check both ends independently, including a short tap for the stomp.
for (const type of ["fins", "salvo", "reverse", "surge", "core", "wind"]) {
	const index = lessons.findIndex((lesson) => lesson.type === type);
	for (const delays of [[0, 12], [12, 0], [18, 0], [18, 18]]) {
		reset();
		game.startLesson(index);
		const practice = state.tutorial;
		let pending;
		let inputs = 0;
		for (let i = 0; i < 410 && !practice.feedback; i++) {
			const cue = game.lessonCue();
			if (cue && inputs < delays.length) pending ??= { cue, at: i + delays[inputs] };
			if (i === pending?.at) {
				respond(pending.cue);
				pending = null;
				inputs++;
			}
			step();
		}
		assert.equal(inputs, 2);
		assert.equal(practice.feedback, "pass", type + " " + delays);
		if (type === "wind") assert.ok(practice.target.windAt);
	}
}
reset();
game.startLesson(lessons.findIndex((lesson) => lesson.type === "core"));
const core = state.tutorial;
for (let i = 0; i < 90 && !state.boss.attack; i++) step();
game.jump();
assert.equal(game.lessonCue(), "");
game.queuePlunge();
for (let i = 0; i < 90 && !player.onGround; i++) step();
assert.equal(state.boss.attack.plunge, false);
for (let i = 0; i < 120 && !game.lessonCue(); i++) step();
assert.equal(game.lessonCue(), "now");
game.jump();
for (let i = 0; i < 180 && !core.feedback; i++) step();
assert.equal(core.feedback, "retry", "a previous landing must clear a queued stomp");
console.log("Second jump cues and early stomp recovery passed");

for (const lesson of lessons.filter((l) => l.challenge || l.type === "fork" || (l.scene === "desert" && l.boss))) {
	reset();
	const index = lessons.indexOf(lesson);
	game.startLesson(index);
	const original = state.tutorial;
	for (let i = 0; i < 490 && !original.feedback; i++) step();
	assert.equal(original.feedback, "retry", lesson.type);
	for (let i = 0; i < 90 && state.tutorial === original; i++) step();
	assert.notEqual(state.tutorial, original);
	assert.equal(state.tutorial.index, index);
	assert.equal(state.tutorial.feedback, "");
	assert.equal(state.tutorial.target?.openedAt ?? null, null);
	if (lesson.boss) assert.equal(state.boss.hp, 1);
}

for (const speed of [6.6, 10, 13.5]) {
	for (const shouldJump of [false, true]) {
		reset("city", speed);
		game.addTerrain();
		const bridge = roads[0];
		assert.ok(bridge.fork);
		assert.equal(game.isSolidGroundAt(bridge.x + bridge.w / 2), false);
		const hurdle = obstacles[0];
		let landed = false;
		for (let i = 0; state.running && i < 470; i++) {
			if (shouldJump && (game.bridgeJumpDue(bridge) ||
				(player.onGround && hurdle.x > player.x && hurdle.x - player.x <= 16 * state.speed))) {
				game.jump();
			}
			step();
			if (player.onGround && game.roadAt(player.x) === bridge) landed = true;
			if (player.x > bridge.x + bridge.w && player.onGround) break;
		}
		assert.equal(landed, shouldJump);
		assert.equal(state.running, shouldJump);
	}
	// A second press just outside either boundary must not be credited when
	// the wind scrolls underneath the runner later.
	for (const offset of [-0.1, 0, 10, 20, 20.1]) {
		reset("desert", speed);
		const o = game.spawnChallenge("desert", player.x + speed * 15);
		game.jump();
		for (let i = 0; i < 15; i++) step();
		o.x = player.x - offset * speed;
		game.jump();
		const inside = offset >= 0 && offset <= 20;
		assert.equal(o.windAt != null, inside);
		for (let i = 0; state.running && !o.passed && i < 90; i++) step();
		assert.equal(o.passed, inside);
		assert.equal(state.running, inside);
	}
	reset("desert", speed);
	const wind = game.spawnChallenge("desert", player.x + speed * 12);
	state.characterId = "csy";
	state.secretReady = true;
	game.jump();
	for (let i = 0; i < 6; i++) step();
	game.jump();
	for (let i = 0; i < 4; i++) step();
	game.jump();
	for (let i = 0; state.running && i < 95; i++) step();
	assert.ok(wind.missed && !wind.passed && !state.running);

	reset("desert", speed);
	state.characterId = "wd";
	state.wdFanActive = true;
	const retry = game.spawnChallenge("desert", player.x + speed * 12);
	for (let i = 0; state.running && !state.wdReviveUsed && i < 60; i++) step();
	assert.ok(state.running && state.wdReviveUsed && obstacles.includes(retry));
	assert.ok(!retry.passed && !retry.missed && retry.x > player.x);
	for (let i = 0; state.running && !retry.passed && i < 160; i++) {
		if (game.challengeCue(retry)) game.jump();
		step();
	}
	assert.ok(state.running && retry.passed && retry.windAt);
}
console.log("Mandatory elevated bridges and wind boundaries passed");

// An incoming shot must keep its warning time and leave a recovery window
// before another jump, no matter which obstacle was queued first.
for (const speed of [6.6, 10, 13.5]) {
	reset("city", speed);
	const arrival = 60 + (1160 - player.x) / (speed + 10);
	const block = { type: "block", x: player.x + speed * arrival, w: 56, y: 294, h: 54 };
	obstacles.push(block);
	assert.equal(game.addCannonball(), false);
	assert.equal(state.nextCannonHigh, false);
	obstacles.pop();
	assert.equal(game.addCannonball(), true);
	game.addPlannedObstacle(block);
	assert.equal(obstacles.length, 0);
	assert.equal(cannonballs.length, 1);
}

for (const scene of ["city", "maze", "desert"]) {
	for (const speed of [6.6, 9, 13.5]) {
		for (const highFirst of scene === "city" ? [true, false] : [false]) {
			for (const delay of [0, 5, 11, 16]) {
				reset(scene, speed);
				const o = game.spawnChallenge(scene, 972, highFirst);
				let pending;
				for (let i = 0; state.running && !o.passed && i < 300; i++) {
					const cue = game.challengeCue(o);
					if (cue) pending ??= { cue, at: i + delay };
					if (i === pending?.at) {
						respond(pending.cue);
						pending = null;
					}
					step();
				}
				assert.ok(o.passed && state.running, [scene, speed, delay].join("/"));
				if (scene === "desert") assert.ok(o.windAt);
				if (scene === "maze") assert.ok(o.openedAt);
			}
		}

		// Inspect the full queue with immunity so unrelated hazards don't end the run.
		reset(scene, speed);
		state.distance = 650;
		state.nextSceneDistance = 1250;
		state.nextChallengeDistance = 715;
		state.obstacleInterval = 1060;
		state.wdReviveInvincibleUntil = 1e8;
		for (let i = 0; i < 4500 && !state.boss; i++) {
			const wind = obstacles.find((item) => item.type === "wind");
			if (wind && game.challengeCue(wind)) game.jump();
			step();
			const o = obstacles.find((item) => item.challenge);
			if (!o) continue;
			assert.equal(cannonballs.length, 0);
			assert.ok(state.elapsed >= state.sandstormUntil);
			for (const item of [...obstacles, ...roads, ...cliffs]) {
				if (o === item) continue;
				const gap = Math.max(o.x - item.x - item.w, item.x - o.x - o.w);
				assert.ok(gap > state.speed * 34, "unsafe challenge spacing");
			}
		}
		assert.ok(state.boss && state.challengeCount >= 2);
	}
}
console.log("Rewinds, alternating gates, gong, wind and course spacing passed");

for (const speed of [6.6, 13.5]) {
	for (const delay of [0, 8, 18]) {
		for (const missFirst of [true, false]) {
			reset("desert", speed);
			state.nextSceneDistance = 0;
			let seals = 2;
			let last;
			let pending;
			const sequence = [];
			for (let i = 0; i < 4200 && state.sceneIndex === sceneIndex("desert"); i++) {
				const attack = state.boss?.attack;
				if (last !== attack) {
					pending = null;
					state.downPressed = false;
					if (attack) sequence.push(attack.type);
					last = attack;
				}
				const skip = missFirst && attack?.type === "core" && sequence.length === 3;
				const cue = game.bossActionCue(attack);
				if (!skip && cue) pending ??= { cue, at: i + delay };
				if (i === pending?.at) {
					respond(pending.cue, attack.spec.high);
					pending = null;
				}
				const scored = attack?.scored;
				step();
				assert.ok(state.running, "worm failed on " + attack?.type);
				if (!scored && attack?.scored) seals--;
				if (state.boss) assert.equal(state.boss.hp, seals);
				if (seals) assert.equal(state.bossEscapes, 0);
			}
			const first = ["eruption", "rock", "core"];
			assert.deepEqual(sequence, [
				...first, ...(missFirst ? first : []), "fins", "rock", "surge", "core",
			]);
			assert.equal(seals, 0);
			assert.equal(state.bossEscapes, 1);
			assert.equal(state.sceneIndex, sceneIndex("city"));
		}
	}
}
console.log("Worm phase changes, missed cores, delayed inputs and escape passed");

function startAttack(scene, type, speed) {
	reset(scene, speed);
	state.nextSceneDistance = 0;
	step();
	const boss = state.boss;
	boss.phase = "fight";
	boss.cleared = 2;
	player.x = game.bossRunX(boss.pattern);
	game.startBossWave(boss);
	assert.equal(boss.attack.type, type);
	return boss.attack;
}

for (const speed of [6.6, 10, 13.5]) {
	for (const delay of [0, 8, 12]) {
		for (const stopAfter of [0, 1, 2, 3]) {
			const drum = startAttack("maze", "drum", speed);
			let pending;
			for (let i = 0; i < 360 && state.boss.attack === drum; i++) {
				const cue = game.bossActionCue(drum);
				if (cue && drum.stomps < stopAfter) pending ??= { cue, at: i + delay };
				if (pending?.at === i) {
					respond(pending.cue);
					pending = null;
				}
				const before = game.drumX(drum, 0);
				const scroll = state.scroll;
				step();
				assert.ok(state.running && state.speed >= speed);
				assert.ok(Math.abs(before - game.drumX(drum, 0) - (state.scroll - scroll)) < 1e-6);
			}
			assert.equal(drum.stomps, stopAfter);
			assert.equal(!!drum.toss, stopAfter === 3);
			assert.equal(state.boss.hp, stopAfter === 3 ? 2 : 3);
			assert.equal(state.boss.cleared, 3);
		}
	}
	reset("desert", speed);
	obstacles.push({ type: "sandstorm", x: 1260, w: 118 });
	step();
	assert.equal(state.sandstormWarningUntil - state.elapsed, 2000);
	assert.equal(state.sandstormUntil, state.sandstormWarningUntil + 8000);
	for (let frame = 0; frame < 125; frame++) step();
	assert.ok(state.sandstormUntil > state.elapsed && state.sandstormWarningUntil < state.elapsed);

	const core = startAttack("desert", "core", speed);
	for (let frame = 0; frame < 240 && !core.scored && state.boss.attack === core; frame++) {
		const x = game.wormCoreX(core);
		const scroll = state.scroll;
		const cue = game.bossActionCue(core);
		if (cue) respond(cue);
		step();
		assert.ok(Math.abs(x - game.wormCoreX(core) - (state.scroll - scroll)) < 1e-6);
	}
	assert.ok(core.scored && state.speed >= speed);
}
for (const [type, expected] of [["eruption", "pass"], ["surge", "retry"]]) {
	reset();
	game.startLesson(lessons.findIndex(l => l.type === type));
	const practice = state.tutorial;
	for (let i = 0; i < 300 && !practice.feedback; i++) {
		if (["now", "first"].includes(game.lessonCue())) game.jump();
		step();
	}
	assert.equal(practice.feedback, expected);
}
console.log("Road speed, drum rewards, missed beats and breach heights passed");
