// Run after pnpm build. Start a local Worker with an ephemeral D1 database.
import assert from "node:assert/strict";
import { unstable_startWorker, unstable_readConfig } from "wrangler";

const config = unstable_readConfig({});
assert.ok(config.main, "The build dropped the leaderboard Worker entry point");
assert.equal(config.assets?.binding, "ASSETS");
assert.ok(config.d1_databases.some((d) => d.binding === "DB" && !d.remote));

const worker = await unstable_startWorker({ dev: { remote: false, persist: false } });
try {
	await worker.ready;
	const base = await worker.url;
	assert.equal(base.hostname, "127.0.0.1");
	const api = new URL("/api/stickman-leaderboard", base);
	const empty = await fetch(api);
	assert.equal(empty.status, 200);
	assert.deepEqual(await empty.json(), { entries: [], weekly: [] });
	for (const score of [27, 91, 35, 41, 50, 61, 91, 74, 33, 66, 5, 9, 0]) {
		const response = await fetch(api, {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({ name: "local", score, character: score === 27 ? "unknown" : "CSY" }),
		});
		assert.equal(response.status, score ? 200 : 400);
		await response.json();
	}
	const { entries, weekly } = await (await fetch(api.href + "/")).json();
	assert.deepEqual(weekly, entries);
	assert.equal(entries[0].character, "csy");
	assert.equal(entries[9].character, null);
	assert.ok(entries[0].created_at && entries[0].id < entries[1].id);
	assert.deepEqual(entries.map((entry) => entry.score), [91, 91, 74, 66, 61, 50, 41, 35, 33, 27]);
	const page = await fetch(new URL("/games/stickman/", base));
	assert.equal(page.status, 200);
	assert.match(await page.text(), /stickman-game-frame/);
	console.log("Static page, local D1 leaderboard, validation and top ten passed");
} finally {
	await worker.dispose();
}
