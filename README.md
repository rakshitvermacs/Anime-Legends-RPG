# ⚔ Anime Legends: Rise of Heroes

A complete 2D anime-style, turn-based RPG battle game — built with vanilla **HTML/CSS/JavaScript** on the frontend and a **Node.js + Express** backend with a lightweight **JSON file database**. No paid services, no build step, no external API keys. Clone it, `npm install`, `npm start`, and play.

![status](https://img.shields.io/badge/status-portfolio--ready-brightgreen) ![node](https://img.shields.io/badge/node-%3E%3D16-green) ![license](https://img.shields.io/badge/license-MIT-blue)

---

## 🎮 Project Explanation

**Anime Legends: Rise of Heroes** is a single-page RPG where the player:

1. Creates a hero and picks one of four anime-styled characters (each tied to a class).
2. Battles through 8 story stages of increasingly difficult enemies, capped by boss fights.
3. Wins XP and coins, levels up, unlocks stronger stats, and climbs a global leaderboard.
4. Manages a small inventory/shop loop (potions, elixirs, permanent stat gems).
5. Collects achievements and a daily login reward.

The **entire project lives in one folder** — the Express server both serves the static frontend *and* exposes the JSON REST API that saves/loads player progress, exactly as required for a clean, portfolio-friendly deployment (e.g. a single Render/Railway/Fly.io service, or a single `git clone` for a recruiter to run locally).

---

## 🧩 Features

### Player System
- Create a named hero and choose a class: **Swordsman, Mage, Ninja, Warrior**
- Full stat block: **HP, Attack, Defense, Speed, Level, Experience, Coins**
- Persistent save/load via the backend API (with automatic `localStorage` fallback if the API is unreachable, so the game is still playable offline)

### Turn-Based Battle System
- Player **Attack**, **Skill**, **Ultimate**, and **Potion** actions
- Enemy AI counter-attacks every turn
- **Critical hits** (with a distinct gold "CRIT!" popup) and damage variance
- Animated **HP bars**, **Ultimate charge meter**, floating damage numbers, hit-shake, lunge, KO, slash and burst VFX — all done in pure CSS/JS (no image/video assets required)
- **Victory** and **Defeat** overlays with reward/achievement summaries

### Characters (4 unique anime heroes)
| Hero | Class | Signature Skill | Ultimate |
|---|---|---|---|
| 🔥 Flame Warrior | Warrior | Inferno Slash | Volcanic Ruin |
| 🥷 Shadow Ninja | Ninja | Shadow Fang | Thousand Cuts |
| ⚡ Lightning Mage | Mage | Thunder Bolt | Judgment Storm |
| 🐉 Dragon Knight | Swordsman | Dragon's Edge | Wyrm's Wrath |

### Enemies (scaling difficulty across 8 stages)
- 👺 Goblin Warrior
- 🥷 Dark Samurai
- 👹 Shadow Beast
- 👑 Demon King *(boss)*

Enemy HP/Attack/Defense scale up with every stage, and the roster loops with a further difficulty multiplier for late-game stages.

### Progression
- Multi-stage **World Map** that unlocks the next stage on victory
- XP → level-up curve with automatic multi-level handling
- Stat growth on level-up, coin rewards, and a shop for permanent Attack/Defense gems

### Extra Portfolio Features
- 🎁 **Daily reward** system (once per real-world day)
- 🏅 **Achievements**: First Blood, Rising Star, Seasoned Hero, Boss Slayer, Battle Veteran, Coin Hoarder, Overwhelming Force
- 🔊 Procedural **sound effects & the mute toggle** — generated at runtime with the Web Audio API, so zero audio files are needed
- 💾 **Save Progress** button + automatic save after every battle
- ⏳ Animated **loading screen**
- 🏆 **Leaderboard** (top players by level → XP → wins)

---

## 🗂 Project Structure

```
Anime_Legends/
│
├── index.html          # All screens (home, character select, battle, inventory, profile, leaderboard)
├── style.css            # Full anime-fantasy dark theme + animations
├── script.js             # Game data, battle engine, screen navigation, API client
├── server.js              # Express server: serves frontend + REST API
├── package.json
├── README.md
│
├── assets/
│   ├── characters/       # (procedural sprites by default — drop art here to upgrade)
│   ├── enemies/
│   ├── effects/
│   └── sounds/
│
└── database/
    └── players.json      # Flat-file JSON "database" of saved players
```

---

## 🚀 Setup & Installation

**Requirements:** [Node.js](https://nodejs.org/) v16 or newer.

```bash
# 1. Clone or download the project, then move into it
cd Anime_Legends

# 2. Install dependencies (just Express)
npm install

# 3. Start the server
npm start
```

Then open your browser at:

```
http://localhost:3000
```

That's it — the same server serves the game and its API, so there's nothing else to configure.

---

## 🔌 API Reference

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/players` | Create a new hero, returns the saved player object with its `id` |
| `GET` | `/api/players/:id` | Load a player's saved progress |
| `PUT` | `/api/players/:id` | Save/update a player's progress |
| `DELETE` | `/api/players/:id` | Delete a player's save |
| `GET` | `/api/leaderboard` | Top 20 players sorted by level → XP → wins |
| `GET` | `/api/health` | Simple health check |

All data is stored in `database/players.json` — easy to inspect, back up, or swap for SQLite later.

---

## 🛠 Tech Stack

- **Frontend:** HTML5, CSS3 (custom properties, keyframe animations, clip-path), vanilla JavaScript (ES modules-free IIFE, no framework/build step)
- **Backend:** Node.js, Express
- **Database:** JSON file storage (`database/players.json`)
- **Audio:** Web Audio API (procedural SFX, no audio files)
- **Fonts:** Google Fonts — Cinzel (display), Rajdhani (UI), Share Tech Mono (data)

---

## 🔮 Future Improvements

- Swap the JSON file database for SQLite (via `better-sqlite3`) for concurrent-write safety
- Add user accounts/authentication so leaderboard entries can't be spoofed
- Add more heroes, enemies, and a proper skill tree per class
- Replace procedural sprites/SFX with real sprite sheets and recorded audio
- Add PvP or co-op battles over WebSockets
- Add equipment/gear system with rarity tiers
- Mobile app wrapper (Capacitor/Electron) for offline play

---

## 📤 GitHub Upload Guide

```bash
# From inside the Anime_Legends folder
git init
git add .
git commit -m "Initial commit: Anime Legends - Rise of Heroes"

# Create a new repo on GitHub first, then:
git branch -M main
git remote add origin https://github.com/<your-username>/anime-legends-rise-of-heroes.git
git push -u origin main
```

Suggested `.gitignore`:
```
node_modules/
.env
```

---

## 💼 LinkedIn Project Description (ready to paste)

> **🎮 Anime Legends: Rise of Heroes — Full-Stack RPG Game**
>
> Built a complete anime-style, turn-based RPG battle game from scratch using vanilla JavaScript, HTML5, and CSS3 on the frontend, with a Node.js + Express backend and a JSON-based persistence layer.
>
> Highlights:
> • Designed a full turn-based combat engine (attacks, skills, ultimates, crits, enemy AI) with animated damage numbers, HP bars, and CSS-driven VFX — no external art or audio assets required, thanks to a procedural Web Audio SFX system.
> • Built a REST API (Express) for player creation, save/load, and a live leaderboard, all served from a single deployable project folder.
> • Implemented full RPG progression: leveling, XP curves, coin economy, a shop, achievements, and a daily reward system.
> • Focused on clean, commented, single-responsibility code and a distinctive dark-fantasy UI with glowing, anime-inspired visual design.
>
> Tech: JavaScript · HTML5 · CSS3 · Node.js · Express · JSON · Web Audio API
> #webdevelopment #javascript #nodejs #gamedev #fullstack #portfolio

---

## 📄 License

MIT — free to use, modify, and showcase in your portfolio.
