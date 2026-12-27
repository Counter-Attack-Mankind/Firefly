type Fetcher = {
	fetch(request: Request): Promise<Response>;
};

type D1PreparedStatement<T = unknown> = {
	bind(...values: unknown[]): D1PreparedStatement<T>;
	run(): Promise<unknown>;
	all<Row = T>(): Promise<{ results?: Row[] }>;
};

type D1Database = {
	prepare<T = unknown>(query: string): D1PreparedStatement<T>;
};

type Env = {
	ASSETS: Fetcher;
	DB?: D1Database;
};

type ScoreEntry = {
	id: number;
	character: string | null;
	name: string;
	score: number;
	created_at: string;
};

const jsonHeaders = {
	"content-type": "application/json; charset=utf-8",
	"cache-control": "no-store",
};

function json(data: unknown, init: ResponseInit = {}) {
	return new Response(JSON.stringify(data), {
		...init,
		headers: {
			...jsonHeaders,
			...(init.headers || {}),
		},
	});
}

function cleanName(value: unknown) {
	const name = String(value || "")
		.replace(/[<>]/g, "")
		.replace(/\s+/g, " ")
		.trim()
		.slice(0, 16);
	return name || "路过的玩家";
}

async function ensureLeaderboardTable(db: D1Database) {
	// Keep the original scores and timestamps on existing deployments.
	const columns = async () => (await db.prepare("PRAGMA table_info(stickman_scores)")
		.all<{ name: string }>()).results ?? [];
	const current = await columns();
	if (!current.length) {
		await db.prepare(`CREATE TABLE IF NOT EXISTS stickman_scores (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			name TEXT NOT NULL,
			score INTEGER NOT NULL,
			character TEXT,
			created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
		)`).run();
	} else if (!current.some(col => col.name === "character")) {
		try {
			await db.prepare("ALTER TABLE stickman_scores ADD COLUMN character TEXT").run();
		} catch (error) {
			// Another request can complete this migration first.
			if (!(await columns()).some(col => col.name === "character")) throw error;
		}
	}
}

async function getBoards(db: D1Database) {
	// SQLite stores UTC. Compute Monday 00:00 in China before converting back.
	const query = (where: string) => db.prepare(
		`SELECT id, name, score, character, created_at FROM stickman_scores
		 ${where} ORDER BY score DESC, created_at ASC, id ASC LIMIT 10`,
	).all<ScoreEntry>();
	const [all, week] = await Promise.all([
		query(""),
		query(`WHERE created_at >= datetime('now','+8 hours','start of day','-6 days','weekday 1','-8 hours')`),
	]);
	return { entries: all.results ?? [], weekly: week.results ?? [] };
}

async function handleLeaderboard(request: Request, env: Env) {
	if (!env.DB) {
		return json(
			{
				error:
					"Leaderboard database is not configured. Bind a Cloudflare D1 database as DB.",
				entries: [],
			},
			{ status: 503 },
		);
	}

	await ensureLeaderboardTable(env.DB);

	if (request.method === "GET") {
		return json(await getBoards(env.DB));
	}

	if (request.method === "POST") {
		let body: { name?: unknown; score?: unknown; character?: unknown };
		try {
			body = await request.json();
		} catch {
			return json({ error: "Invalid JSON" }, { status: 400 });
		}

		const score = Math.floor(Number(body?.score));
		if (!Number.isFinite(score) || score <= 0 || score > 999999) {
			return json({ error: "Invalid score" }, { status: 400 });
		}

		const character = String(body.character ?? "").toLowerCase();
		const valid = ["lsj", "pdh", "js", "wd", "ljw", "csy"].includes(character);
		const row = await env.DB.prepare(
			"INSERT INTO stickman_scores (name, score, character) VALUES (?, ?, ?) RETURNING id",
		)
			.bind(cleanName(body.name), score, valid ? character : null)
			.all<{ id: number }>();

		return json({ ...(await getBoards(env.DB)), submittedId: row.results?.[0]?.id });
	}

	return json({ error: "Method not allowed" }, { status: 405 });
}

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url);
		if (url.pathname.replace(/\/$/, "") === "/api/stickman-leaderboard") {
			return handleLeaderboard(request, env);
		}
		return env.ASSETS.fetch(request);
	},
};
