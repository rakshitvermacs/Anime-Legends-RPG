/**
 * Anime Legends: Rise of Heroes — Backend Server
 * ------------------------------------------------
 * A small Express server that:
 *   1. Serves the static frontend (HTML/CSS/JS/assets).
 *   2. Exposes a REST API for creating, saving, and loading player profiles.
 *   3. Exposes a leaderboard endpoint sorted by level / experience.
 *   4. Persists everything to a flat JSON file (database/players.json) —
 *      no paid services, no external database required.
 */

const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

// ---------------------------------------------------------------------------
// Paths & constants
// ---------------------------------------------------------------------------
const DB_PATH = path.join(__dirname, "database", "players.json");
const PUBLIC_DIR = __dirname; // frontend files live at project root

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------
// Frontend and API share the same origin (this same server), so no CORS
// middleware is required. If you later split the frontend to another host,
// add the `cors` package back and re-enable `app.use(cors())` here.
app.use(express.json({ limit: "1mb" }));
app.use(express.static(PUBLIC_DIR)); // serves index.html, style.css, script.js, assets/

// ---------------------------------------------------------------------------
// Tiny JSON "database" helpers
// ---------------------------------------------------------------------------

/** Ensure the database file/folder exist before we try to read them. */
function ensureDatabase() {
  const dbDir = path.dirname(DB_PATH);
  if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify({ players: [] }, null, 2));
  }
}

/** Read all players from the JSON database. */
function readDatabase() {
  ensureDatabase();
  try {
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw || "{}");
    if (!Array.isArray(parsed.players)) parsed.players = [];
    return parsed;
  } catch (err) {
    console.error("Failed to read database, resetting it:", err.message);
    const fresh = { players: [] };
    fs.writeFileSync(DB_PATH, JSON.stringify(fresh, null, 2));
    return fresh;
  }
}

/** Persist the full players list back to disk. */
function writeDatabase(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

/** Generate a short, reasonably unique player id. */
function generateId() {
  return "hero_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
}

// ---------------------------------------------------------------------------
// API Routes
// ---------------------------------------------------------------------------

/**
 * POST /api/players
 * Create a brand new player record and return it (including its new id).
 * Body: { name, className, characterId }
 */
app.post("/api/players", (req, res) => {
  const { name, className, characterId } = req.body || {};

  if (!name || typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ error: "A hero name is required." });
  }

  const db = readDatabase();

  const newPlayer = {
    id: generateId(),
    name: name.trim().slice(0, 20),
    className: className || "Warrior",
    characterId: characterId || "flame_warrior",
    level: 1,
    xp: 0,
    xpToNext: 100,
    coins: 150,
    stage: 1,
    stats: { hp: 100, maxHp: 100, attack: 20, defense: 10, speed: 12 },
    inventory: { potions: 3, elixirs: 1 },
    unlockedSkills: ["basic_skill"],
    achievements: [],
    lastDailyReward: null,
    wins: 0,
    losses: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  db.players.push(newPlayer);
  writeDatabase(db);

  res.status(201).json(newPlayer);
});

/**
 * GET /api/players/:id
 * Load a single player's saved progress.
 */
app.get("/api/players/:id", (req, res) => {
  const db = readDatabase();
  const player = db.players.find((p) => p.id === req.params.id);
  if (!player) return res.status(404).json({ error: "Player not found." });
  res.json(player);
});

/**
 * PUT /api/players/:id
 * Save/update a player's full progress (level, xp, coins, stats, etc).
 */
app.put("/api/players/:id", (req, res) => {
  const db = readDatabase();
  const index = db.players.findIndex((p) => p.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Player not found." });

  const updated = {
    ...db.players[index],
    ...req.body,
    id: db.players[index].id, // id can never be overwritten
    updatedAt: new Date().toISOString()
  };

  db.players[index] = updated;
  writeDatabase(db);

  res.json(updated);
});

/**
 * DELETE /api/players/:id
 * Wipe a player's save (used by "reset progress" in the profile screen).
 */
app.delete("/api/players/:id", (req, res) => {
  const db = readDatabase();
  const next = db.players.filter((p) => p.id !== req.params.id);
  writeDatabase({ players: next });
  res.json({ success: true });
});

/**
 * GET /api/leaderboard
 * Top players sorted by level, then xp, then wins.
 */
app.get("/api/leaderboard", (req, res) => {
  const db = readDatabase();
  const top = [...db.players]
    .sort((a, b) => b.level - a.level || b.xp - a.xp || b.wins - a.wins)
    .slice(0, 20)
    .map((p) => ({
      name: p.name,
      className: p.className,
      level: p.level,
      wins: p.wins,
      coins: p.coins,
      stage: p.stage
    }));
  res.json(top);
});

/** Health check — handy for confirming the server + db are alive. */
app.get("/api/health", (req, res) => {
  const db = readDatabase();
  res.json({ status: "ok", players: db.players.length });
});

// Fallback: any unmatched non-API route serves the SPA shell.
app.get(/^(?!\/api).*/, (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "index.html"));
});

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
ensureDatabase();
app.listen(PORT, () => {
  console.log("=================================================");
  console.log("  Anime Legends: Rise of Heroes — server running");
  console.log(`  http://localhost:${PORT}`);
  console.log("=================================================");
});
