/**
 * ANIME LEGENDS: RISE OF HEROES — GAME CLIENT
 * ---------------------------------------------------------------------
 * Single-file game controller: screen navigation, game data, the
 * turn-based battle system, inventory/shop, achievements, daily
 * rewards, and a thin API client that talks to server.js (with a
 * localStorage fallback so the game still works if the API is
 * unreachable).
 * ---------------------------------------------------------------------
 */

(() => {
  "use strict";

  // =====================================================================
  // GAME DATA
  // =====================================================================

  /** The four playable classes and their base combat identity. */
  const CLASSES = {
    Swordsman: { hp: 110, attack: 22, defense: 14, speed: 10 },
    Mage: { hp: 80, attack: 28, defense: 8, speed: 13 },
    Ninja: { hp: 85, attack: 24, defense: 9, speed: 18 },
    Warrior: { hp: 120, attack: 20, defense: 16, speed: 8 }
  };

  /** Preset anime heroes. Each maps to a class and carries unique skills. */
  const CHARACTERS = [
    {
      id: "flame_warrior",
      name: "Flame Warrior",
      className: "Warrior",
      icon: "🔥",
      desc: "A battle-hardened berserker wreathed in living flame. Trades finesse for raw destructive power.",
      skill: { name: "Inferno Slash", desc: "A blazing strike dealing 160% attack as fire damage.", power: 1.6 },
      ultimate: { name: "Volcanic Ruin", desc: "Unleashes a cataclysmic eruption for 280% attack damage.", power: 2.8 }
    },
    {
      id: "shadow_ninja",
      name: "Shadow Ninja",
      className: "Ninja",
      icon: "🥷",
      desc: "A silent assassin who strikes from the void before the enemy can react.",
      skill: { name: "Shadow Fang", desc: "A swift double-strike dealing 150% attack damage.", power: 1.5 },
      ultimate: { name: "Thousand Cuts", desc: "A relentless flurry dealing 260% attack damage.", power: 2.6 }
    },
    {
      id: "lightning_mage",
      name: "Lightning Mage",
      className: "Mage",
      icon: "⚡",
      desc: "A prodigy of the storm arts, channeling raw arcane voltage through her staff.",
      skill: { name: "Thunder Bolt", desc: "A crackling bolt dealing 170% attack as lightning damage.", power: 1.7 },
      ultimate: { name: "Judgment Storm", desc: "Calls down a devastating storm for 300% attack damage.", power: 3.0 }
    },
    {
      id: "dragon_knight",
      name: "Dragon Knight",
      className: "Swordsman",
      icon: "🐉",
      desc: "A noble blade-master bonded to an ancient dragon spirit that fuels every strike.",
      skill: { name: "Dragon's Edge", desc: "A draconic slash dealing 155% attack damage.", power: 1.55 },
      ultimate: { name: "Wyrm's Wrath", desc: "Channels the dragon spirit for 270% attack damage.", power: 2.7 }
    }
  ];

  /** Enemy roster. Base stats scale up per stage in getEnemyForStage(). */
  const ENEMY_TEMPLATES = [
    { name: "Goblin Warrior", icon: "👺", hp: 60, attack: 12, defense: 5, speed: 8, boss: false },
    { name: "Dark Samurai", icon: "🥷", hp: 90, attack: 18, defense: 10, speed: 14, boss: false },
    { name: "Shadow Beast", icon: "👹", hp: 130, attack: 22, defense: 12, speed: 11, boss: false },
    { name: "Demon King", icon: "👑", hp: 260, attack: 30, defense: 16, speed: 15, boss: true }
  ];

  const TOTAL_STAGES = 8;

  const SHOP_ITEMS = [
    { id: "potion", name: "Health Potion", icon: "🧪", desc: "Restores 40 HP in battle.", cost: 25 },
    { id: "elixir", name: "Greater Elixir", icon: "🍶", desc: "Restores 100 HP in battle.", cost: 60 },
    { id: "atk_gem", name: "Attack Gem", icon: "💎", desc: "Permanently +3 Attack.", cost: 120 },
    { id: "def_gem", name: "Defense Gem", icon: "🛡", desc: "Permanently +3 Defense.", cost: 120 }
  ];

  const ACHIEVEMENTS = [
    { id: "first_blood", icon: "🩸", name: "First Blood", desc: "Win your first battle." },
    { id: "level_5", icon: "⭐", name: "Rising Star", desc: "Reach Level 5." },
    { id: "level_10", icon: "🌟", name: "Seasoned Hero", desc: "Reach Level 10." },
    { id: "boss_slayer", icon: "👑", name: "Boss Slayer", desc: "Defeat a boss enemy." },
    { id: "ten_wins", icon: "🏆", name: "Battle Veteran", desc: "Win 10 battles." },
    { id: "rich", icon: "🪙", name: "Coin Hoarder", desc: "Hold 500 coins at once." },
    { id: "ultimate_user", icon: "💥", name: "Overwhelming Force", desc: "Land your first Ultimate attack." }
  ];

  // =====================================================================
  // SOUND — procedural Web Audio, no external files needed
  // =====================================================================
  const SFX = (() => {
    let ctx = null;
    let muted = false;

    function getCtx() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ctx = new AC();
      }
      return ctx;
    }

    function beep({ freq = 440, duration = 0.12, type = "sine", gain = 0.08, glideTo = null }) {
      if (muted) return;
      const audioCtx = getCtx();
      if (!audioCtx) return;
      if (audioCtx.state === "suspended") audioCtx.resume();

      const osc = audioCtx.createOscillator();
      const amp = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, audioCtx.currentTime + duration);
      amp.gain.setValueAtTime(gain, audioCtx.currentTime);
      amp.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
      osc.connect(amp).connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    }

    return {
      toggleMute() { muted = !muted; return muted; },
      isMuted() { return muted; },
      click: () => beep({ freq: 320, duration: 0.06, type: "square", gain: 0.05 }),
      attack: () => beep({ freq: 180, duration: 0.15, type: "sawtooth", gain: 0.1, glideTo: 60 }),
      skill: () => beep({ freq: 500, duration: 0.22, type: "triangle", gain: 0.09, glideTo: 900 }),
      ultimate: () => {
        beep({ freq: 100, duration: 0.4, type: "sawtooth", gain: 0.12, glideTo: 700 });
        setTimeout(() => beep({ freq: 700, duration: 0.3, type: "square", gain: 0.08 }), 120);
      },
      hit: () => beep({ freq: 140, duration: 0.1, type: "square", gain: 0.09 }),
      heal: () => beep({ freq: 440, duration: 0.2, type: "sine", gain: 0.08, glideTo: 660 }),
      victory: () => {
        [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep({ freq: f, duration: 0.25, type: "triangle", gain: 0.08 }), i * 110));
      },
      defeat: () => {
        [300, 250, 200, 140].forEach((f, i) => setTimeout(() => beep({ freq: f, duration: 0.3, type: "sawtooth", gain: 0.08 }), i * 140));
      },
      levelUp: () => {
        [400, 500, 650, 900].forEach((f, i) => setTimeout(() => beep({ freq: f, duration: 0.18, type: "sine", gain: 0.09 }), i * 90));
      },
      coin: () => beep({ freq: 900, duration: 0.08, type: "square", gain: 0.06, glideTo: 1200 })
    };
  })();

  // =====================================================================
  // API CLIENT — talks to server.js; falls back to localStorage
  // =====================================================================
  const API = {
    base: "/api",
    async createPlayer(payload) {
      try {
        const res = await fetch(`${this.base}/players`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error("create failed");
        return await res.json();
      } catch (e) {
        console.warn("API unavailable, using local fallback:", e.message);
        return null;
      }
    },
    async savePlayer(id, payload) {
      try {
        const res = await fetch(`${this.base}/players/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error("save failed");
        return await res.json();
      } catch (e) {
        console.warn("Save to server failed, keeping local copy only:", e.message);
        return null;
      }
    },
    async loadPlayer(id) {
      try {
        const res = await fetch(`${this.base}/players/${id}`);
        if (!res.ok) throw new Error("not found");
        return await res.json();
      } catch (e) {
        return null;
      }
    },
    async getLeaderboard() {
      try {
        const res = await fetch(`${this.base}/leaderboard`);
        if (!res.ok) throw new Error("leaderboard failed");
        return await res.json();
      } catch (e) {
        return null;
      }
    }
  };

  // =====================================================================
  // LOCAL PERSISTENCE (backup / offline fallback)
  // =====================================================================
  const LOCAL_KEY = "anime_legends_save_v1";
  const Local = {
    save(player) { localStorage.setItem(LOCAL_KEY, JSON.stringify(player)); },
    load() {
      try { return JSON.parse(localStorage.getItem(LOCAL_KEY)); } catch { return null; }
    },
    clear() { localStorage.removeItem(LOCAL_KEY); }
  };

  // =====================================================================
  // GAME STATE
  // =====================================================================
  let player = null;          // the active player object (mirrors server schema)
  let selectedCharacter = null; // character chosen on the select screen (pre-confirm)
  let currentEnemy = null;    // live enemy instance during battle
  let battleActive = false;
  let playerUltCharge = 0;    // 0-100
  let pendingStageOnWin = null;

  // =====================================================================
  // DOM HELPERS
  // =====================================================================
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function showScreen(id) {
    $$(".screen").forEach((s) => s.classList.remove("active"));
    const target = document.getElementById(id);
    if (target) target.classList.add("active");
    const nav = $("#game-nav");
    if (nav) nav.classList.toggle("hidden", id === "screen-loading" || id === "screen-home" || id === "screen-character-select" || id === "screen-battle");
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  }

  function toast(msg, ms = 2200) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.add("hidden"), ms);
  }

  // =====================================================================
  // LOADING SCREEN
  // =====================================================================
  function runLoadingSequence() {
    const fill = $("#loading-bar-fill");
    const label = $("#loading-label");
    const steps = ["Summoning the realm…", "Forging weapons…", "Awakening spirits…", "Loading battle arenas…", "Ready!"];
    let pct = 0;
    let i = 0;
    const interval = setInterval(() => {
      pct += Math.random() * 22 + 8;
      if (pct >= 100) pct = 100;
      fill.style.width = pct + "%";
      const stepIndex = Math.min(steps.length - 1, Math.floor((pct / 100) * (steps.length - 1)));
      if (stepIndex !== i) { i = stepIndex; label.textContent = steps[i]; }
      if (pct >= 100) {
        clearInterval(interval);
        setTimeout(() => { showScreen("screen-home"); refreshHomeHint(); }, 350);
      }
    }, 220);
  }

  function refreshHomeHint() {
    const hint = $(".home-hint");
    const saved = Local.load();
    if (saved) {
      hint.textContent = `Welcome back, ${saved.name}! Continue your journey or start anew.`;
    } else {
      hint.textContent = "No hero saved yet? Start a New Adventure to create one.";
    }
  }

  // =====================================================================
  // CHARACTER SELECT SCREEN
  // =====================================================================
  function buildCharacterGrid() {
    const grid = $("#character-grid");
    grid.innerHTML = "";
    CHARACTERS.forEach((c) => {
      const card = document.createElement("button");
      card.className = "char-card";
      card.dataset.id = c.id;
      card.innerHTML = `
        <div class="char-card-icon">${c.icon}</div>
        <div class="char-card-name">${c.name}</div>
        <div class="char-card-class">${c.className}</div>
      `;
      card.addEventListener("click", () => selectCharacter(c.id));
      grid.appendChild(card);
    });
  }

  function selectCharacter(id) {
    SFX.click();
    selectedCharacter = CHARACTERS.find((c) => c.id === id);
    $$(".char-card").forEach((card) => card.classList.toggle("selected", card.dataset.id === id));

    $("#char-detail-empty").classList.add("hidden");
    const detail = $("#char-detail");
    detail.classList.remove("hidden");

    $("#char-detail-icon").textContent = selectedCharacter.icon;
    $("#char-detail-name").textContent = selectedCharacter.name;
    $("#char-detail-class").textContent = selectedCharacter.className;
    $("#char-detail-desc").textContent = selectedCharacter.desc;

    const base = CLASSES[selectedCharacter.className];
    const statsWrap = $("#char-detail-stats");
    const maxVals = { hp: 120, attack: 30, defense: 18, speed: 20 };
    statsWrap.innerHTML = ["hp", "attack", "defense", "speed"].map((k) => {
      const label = { hp: "HP", attack: "ATK", defense: "DEF", speed: "SPD" }[k];
      const pct = Math.min(100, (base[k] / maxVals[k]) * 100);
      return `<div class="stat-bar-row">
        <span class="stat-bar-label">${label}</span>
        <div class="stat-bar-track"><div class="stat-bar-fill" style="width:${pct}%"></div></div>
        <span class="stat-bar-value">${base[k]}</span>
      </div>`;
    }).join("");

    $("#char-detail-skills").innerHTML = `
      <div class="skill-chip"><b>${selectedCharacter.skill.name}</b> — ${selectedCharacter.skill.desc}</div>
      <div class="skill-chip"><b>${selectedCharacter.ultimate.name}</b> (Ultimate) — ${selectedCharacter.ultimate.desc}</div>
    `;

    $("#btn-confirm-character").disabled = !$("#hero-name-input").value.trim();
  }

  async function confirmCharacter() {
    const name = $("#hero-name-input").value.trim();
    if (!selectedCharacter || !name) return;
    SFX.click();

    const base = CLASSES[selectedCharacter.className];
    const newPlayer = {
      id: null,
      name,
      className: selectedCharacter.className,
      characterId: selectedCharacter.id,
      level: 1,
      xp: 0,
      xpToNext: 100,
      coins: 150,
      stage: 1,
      stats: { hp: base.hp, maxHp: base.hp, attack: base.attack, defense: base.defense, speed: base.speed },
      inventory: { potions: 3, elixirs: 1 },
      unlockedSkills: ["basic_skill"],
      achievements: [],
      lastDailyReward: null,
      wins: 0,
      losses: 0
    };

    const created = await API.createPlayer(newPlayer);
    player = created || { ...newPlayer, id: "local_" + Date.now() };
    Local.save(player);
    toast(`${player.name} the ${selectedCharacter.name} has entered the realm!`);
    goToMap();
  }

  // =====================================================================
  // WORLD MAP / STAGE SELECT
  // =====================================================================
  function goToMap() {
    renderMap();
    showScreen("screen-map");
  }

  function getEnemyForStage(stageNum) {
    // Cycle through templates, scaling stats up with each stage index.
    const template = ENEMY_TEMPLATES[(stageNum - 1) % ENEMY_TEMPLATES.length];
    const tier = Math.floor((stageNum - 1) / ENEMY_TEMPLATES.length); // extra scaling loops
    const scale = 1 + (stageNum - 1) * 0.18 + tier * 0.3;
    return {
      name: stageNum > ENEMY_TEMPLATES.length && template.boss ? `${template.name} II` : template.name,
      icon: template.icon,
      boss: template.boss,
      level: stageNum,
      maxHp: Math.round(template.hp * scale),
      hp: Math.round(template.hp * scale),
      attack: Math.round(template.attack * scale),
      defense: Math.round(template.defense * scale),
      speed: Math.round(template.speed * scale)
    };
  }

  function renderMap() {
    $("#map-player-card").innerHTML = `
      <span style="font-size:1.8rem">${getCharacterIcon()}</span>
      <span><b>${player.name}</b> — Lv.${player.level} ${player.className} &nbsp;|&nbsp; 🪙 ${player.coins} &nbsp;|&nbsp; Stage ${player.stage}/${TOTAL_STAGES}</span>
    `;

    const list = $("#stage-list");
    list.innerHTML = "";
    for (let s = 1; s <= TOTAL_STAGES; s++) {
      const enemy = getEnemyForStage(s);
      const locked = s > player.stage;
      const card = document.createElement("div");
      card.className = "stage-card" + (locked ? " locked" : "") + (enemy.boss ? " boss" : "");
      card.innerHTML = `
        <div class="stage-card-info">
          <h4>${locked ? "🔒 " : ""}Stage ${s}: ${enemy.name} ${enemy.boss ? '<span class="stage-card-tag">BOSS</span>' : ""}</h4>
          <p>Lv.${s} · HP ${enemy.maxHp} · ATK ${enemy.attack}</p>
        </div>
        <div>${locked ? "" : "⚔"}</div>
      `;
      if (!locked) {
        card.addEventListener("click", () => startBattle(s));
      }
      list.appendChild(card);
    }
  }

  function getCharacterIcon() {
    const c = CHARACTERS.find((c) => c.id === player.characterId);
    return c ? c.icon : "🗡";
  }
  function getCharacterDef() {
    return CHARACTERS.find((c) => c.id === player.characterId) || CHARACTERS[0];
  }

  // =====================================================================
  // BATTLE SYSTEM
  // =====================================================================
  function startBattle(stageNum) {
    SFX.click();
    pendingStageOnWin = stageNum;
    currentEnemy = getEnemyForStage(stageNum);
    battleActive = true;
    playerUltCharge = 0;

    // Reset player HP to full at the start of each battle (classic RPG stage flow).
    player.stats.hp = player.stats.maxHp;

    $("#battle-stage-label").textContent = `Stage ${stageNum}`;
    $("#player-name").textContent = player.name;
    $("#player-level").textContent = `Lv.${player.level}`;
    $("#player-sprite").textContent = getCharacterIcon();
    $("#enemy-name").textContent = currentEnemy.name;
    $("#enemy-level").textContent = `Lv.${currentEnemy.level}`;
    $("#enemy-sprite").textContent = currentEnemy.icon;
    $("#enemy-sprite").classList.remove("ko");
    $("#player-sprite").classList.remove("ko");
    $("#potion-count").textContent = player.inventory.potions;

    updateBattleBars(true);
    setBattleLog([`A wild ${currentEnemy.name} appears!`]);
    setTurnLabel(true);
    setBattleButtonsEnabled(true);
    showScreen("screen-battle");
  }

  function updateBattleBars(instant = false) {
    const pPct = Math.max(0, (player.stats.hp / player.stats.maxHp) * 100);
    const ePct = Math.max(0, (currentEnemy.hp / currentEnemy.maxHp) * 100);
    $("#player-hp-fill").style.width = pPct + "%";
    $("#enemy-hp-fill").style.width = ePct + "%";
    $("#player-hp-text").textContent = `${Math.max(0, Math.round(player.stats.hp))}/${player.stats.maxHp}`;
    $("#enemy-hp-text").textContent = `${Math.max(0, Math.round(currentEnemy.hp))}/${currentEnemy.maxHp}`;
    $("#player-mp-fill").style.width = playerUltCharge + "%";
    $("#btn-ultimate").disabled = playerUltCharge < 100 || !battleActive;
    $("#potion-count").textContent = player.inventory.potions;
  }

  function setTurnLabel(playerTurn) {
    const label = $("#battle-turn-label");
    label.textContent = playerTurn ? "Your Turn" : "Enemy Turn";
    label.classList.toggle("enemy-turn", !playerTurn);
  }

  function setBattleLog(lines) {
    const log = $("#battle-log");
    log.innerHTML = lines.map((l) => `<p>${l}</p>`).join("");
  }
  function appendBattleLog(line) {
    const log = $("#battle-log");
    const p = document.createElement("p");
    p.textContent = line;
    log.appendChild(p);
    while (log.children.length > 4) log.removeChild(log.firstChild);
  }

  function setBattleButtonsEnabled(enabled) {
    $$(".action-btn").forEach((b) => {
      if (b.id === "btn-ultimate") { b.disabled = !enabled || playerUltCharge < 100; }
      else { b.disabled = !enabled; }
    });
  }

  function spawnDamagePopup(target, text, cls) {
    const layer = target === "player" ? $("#player-fx") : $("#enemy-fx");
    const el = document.createElement("div");
    el.className = "dmg-popup" + (cls ? " " + cls : "");
    el.textContent = text;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 900);
  }
  function spawnSlash(target) {
    const layer = target === "player" ? $("#player-fx") : $("#enemy-fx");
    const el = document.createElement("div");
    el.className = "slash-fx";
    layer.appendChild(el);
    setTimeout(() => el.remove(), 450);
  }
  function spawnBurst(target) {
    const layer = target === "player" ? $("#player-fx") : $("#enemy-fx");
    const el = document.createElement("div");
    el.className = "burst-fx";
    layer.appendChild(el);
    setTimeout(() => el.remove(), 550);
  }

  function rollCrit() { return Math.random() < 0.18; }

  /** Core damage formula shared by player + enemy actions. */
  function computeDamage(attackerAtk, defenderDef, multiplier = 1) {
    const variance = 0.9 + Math.random() * 0.2; // ±10%
    const raw = (attackerAtk * multiplier - defenderDef * 0.5) * variance;
    return Math.max(4, Math.round(raw));
  }

  async function handlePlayerAction(action) {
    if (!battleActive) return;
    setBattleButtonsEnabled(false);
    const charDef = getCharacterDef();

    if (action === "item") {
      if (player.inventory.potions <= 0) {
        appendBattleLog("No potions left!");
        setBattleButtonsEnabled(true);
        return;
      }
      player.inventory.potions -= 1;
      const heal = 40;
      player.stats.hp = Math.min(player.stats.maxHp, player.stats.hp + heal);
      SFX.heal();
      spawnDamagePopup("player", `+${heal}`, "heal");
      appendBattleLog(`${player.name} drinks a Health Potion and recovers ${heal} HP!`);
      updateBattleBars();
      await wait(700);
      return enemyTurn();
    }

    let multiplier = 1;
    let label = "attacks";
    let isCrit = rollCrit();

    if (action === "attack") {
      multiplier = 1;
      label = "attacks";
      SFX.attack();
      $("#player-sprite").classList.add("attack-lunge-right");
      playerUltCharge = Math.min(100, playerUltCharge + 20);
    } else if (action === "skill") {
      multiplier = charDef.skill.power;
      label = `uses ${charDef.skill.name}`;
      SFX.skill();
      spawnBurst("enemy");
      playerUltCharge = Math.min(100, playerUltCharge + 30);
    } else if (action === "ultimate") {
      if (playerUltCharge < 100) { setBattleButtonsEnabled(true); return; }
      multiplier = charDef.ultimate.power;
      label = `unleashes ${charDef.ultimate.name}`;
      isCrit = true; // ultimates always land hard
      SFX.ultimate();
      spawnBurst("enemy");
      playerUltCharge = 0;
      unlockAchievement("ultimate_user");
    }

    await wait(250);
    spawnSlash("enemy");
    let dmg = computeDamage(player.stats.attack, currentEnemy.defense, multiplier);
    if (isCrit) dmg = Math.round(dmg * 1.6);
    currentEnemy.hp = Math.max(0, currentEnemy.hp - dmg);

    SFX.hit();
    $("#enemy-sprite").classList.remove("hit"); void $("#enemy-sprite").offsetWidth; $("#enemy-sprite").classList.add("hit");
    spawnDamagePopup("enemy", (isCrit ? "CRIT! " : "") + `-${dmg}`, isCrit ? "crit" : "");
    appendBattleLog(`${player.name} ${label}${isCrit ? " — Critical Hit!" : ""} for ${dmg} damage!`);
    updateBattleBars();
    $("#player-sprite").classList.remove("attack-lunge-right");

    await wait(500);

    if (currentEnemy.hp <= 0) {
      $("#enemy-sprite").classList.add("ko");
      return endBattle(true);
    }

    enemyTurn();
  }

  async function enemyTurn() {
    setTurnLabel(false);
    await wait(500);

    const isCrit = rollCrit();
    let dmg = computeDamage(currentEnemy.attack, player.stats.defense, 1);
    if (isCrit) dmg = Math.round(dmg * 1.5);

    $("#enemy-sprite").classList.add("attack-lunge-left");
    SFX.attack();
    await wait(250);
    spawnSlash("player");
    player.stats.hp = Math.max(0, player.stats.hp - dmg);
    SFX.hit();
    $("#player-sprite").classList.remove("hit"); void $("#player-sprite").offsetWidth; $("#player-sprite").classList.add("hit");
    spawnDamagePopup("player", (isCrit ? "CRIT! " : "") + `-${dmg}`, isCrit ? "crit" : "");
    appendBattleLog(`${currentEnemy.name} strikes back${isCrit ? " — Critical Hit!" : ""} for ${dmg} damage!`);
    updateBattleBars();
    $("#enemy-sprite").classList.remove("attack-lunge-left");

    await wait(500);

    if (player.stats.hp <= 0) {
      $("#player-sprite").classList.add("ko");
      return endBattle(false);
    }

    setTurnLabel(true);
    setBattleButtonsEnabled(true);
  }

  function wait(ms) { return new Promise((res) => setTimeout(res, ms)); }

  async function endBattle(won) {
    battleActive = false;
    setBattleButtonsEnabled(false);

    if (won) {
      SFX.victory();
      const xpGain = 30 + currentEnemy.level * 12 + (currentEnemy.boss ? 60 : 0);
      const coinGain = 15 + currentEnemy.level * 6 + (currentEnemy.boss ? 40 : 0);
      player.xp += xpGain;
      player.coins += coinGain;
      player.wins += 1;
      if (pendingStageOnWin === player.stage && player.stage < TOTAL_STAGES) player.stage += 1;

      const newlyUnlocked = [];
      if (unlockAchievement("first_blood")) newlyUnlocked.push("first_blood");
      if (player.wins >= 10 && unlockAchievement("ten_wins")) newlyUnlocked.push("ten_wins");
      if (currentEnemy.boss && unlockAchievement("boss_slayer")) newlyUnlocked.push("boss_slayer");
      if (player.coins >= 500 && unlockAchievement("rich")) newlyUnlocked.push("rich");

      const leveledUp = await grantXpAndLevel();
      if (leveledUp.length) {
        leveledUp.forEach((lvl) => {
          if (lvl >= 5) { if (unlockAchievement("level_5")) newlyUnlocked.push("level_5"); }
          if (lvl >= 10) { if (unlockAchievement("level_10")) newlyUnlocked.push("level_10"); }
        });
      }

      $("#result-title").textContent = "VICTORY!";
      $("#result-title").classList.remove("defeat");
      $("#result-rewards").innerHTML = `
        <div>XP Gained: <b>+${xpGain}</b></div>
        <div>Coins Earned: <b>+${coinGain} 🪙</b></div>
        ${leveledUp.length ? `<div>Level Up! Now Level <b>${player.level}</b></div>` : ""}
      `;
      $("#result-achievements").innerHTML = newlyUnlocked
        .map((id) => ACHIEVEMENTS.find((a) => a.id === id))
        .filter(Boolean)
        .map((a) => `<div class="achievement-toast-line">🏅 Achievement Unlocked: <b>${a.name}</b></div>`)
        .join("");

      SFX.coin();
    } else {
      SFX.defeat();
      player.losses += 1;
      $("#result-title").textContent = "DEFEATED…";
      $("#result-title").classList.add("defeat");
      $("#result-rewards").innerHTML = `<div>Your hero has fallen in battle. Heal up and try again!</div>`;
      $("#result-achievements").innerHTML = "";
      player.stats.hp = Math.round(player.stats.maxHp * 0.5); // revive with half HP
    }

    persistPlayer();
    $("#battle-result-overlay").classList.remove("hidden");
  }

  /** Applies queued XP, handling multi-level-ups in one battle. Returns array of levels reached. */
  async function grantXpAndLevel() {
    const levelsReached = [];
    while (player.xp >= player.xpToNext) {
      player.xp -= player.xpToNext;
      player.level += 1;
      player.xpToNext = Math.round(player.xpToNext * 1.25);
      const base = CLASSES[player.className];
      player.stats.maxHp += Math.round(base.hp * 0.12);
      player.stats.attack += Math.round(base.attack * 0.10);
      player.stats.defense += Math.round(base.defense * 0.10);
      player.stats.speed += Math.round(base.speed * 0.08);
      player.stats.hp = player.stats.maxHp;
      levelsReached.push(player.level);
      SFX.levelUp();
    }
    return levelsReached;
  }

  /** Returns true if newly unlocked (was not already unlocked). */
  function unlockAchievement(id) {
    if (!player.achievements.includes(id)) {
      player.achievements.push(id);
      return true;
    }
    return false;
  }

  function closeBattleResult() {
    $("#battle-result-overlay").classList.add("hidden");
    if (player.stats.hp <= 0 || player.losses > 0) {
      // ensure hp never displays 0 outside battle after a loss
      if (player.stats.hp <= 0) player.stats.hp = Math.round(player.stats.maxHp * 0.5);
    }
    goToMap();
  }

  function fleeBattle() {
    if (!battleActive) { goToMap(); return; }
    battleActive = false;
    appendBattleLog("You fled the battle!");
    setTimeout(() => goToMap(), 400);
  }

  // =====================================================================
  // INVENTORY / SHOP
  // =====================================================================
  function renderInventory() {
    $("#inventory-coins").textContent = `🪙 ${player.coins}`;

    const owned = [
      { icon: "🧪", name: "Health Potion", desc: "Restores 40 HP in battle.", qty: player.inventory.potions },
      { icon: "🍶", name: "Greater Elixir", desc: "Restores 100 HP in battle.", qty: player.inventory.elixirs }
    ];
    $("#inventory-items").innerHTML = owned.map((it) => `
      <div class="item-card">
        <div class="item-card-icon">${it.icon}</div>
        <div class="item-card-name">${it.name}</div>
        <div class="item-card-desc">${it.desc}</div>
        <div class="item-card-qty">Owned: ${it.qty}</div>
      </div>
    `).join("");

    $("#shop-items").innerHTML = SHOP_ITEMS.map((it) => `
      <div class="item-card">
        <div class="item-card-icon">${it.icon}</div>
        <div class="item-card-name">${it.name}</div>
        <div class="item-card-desc">${it.desc}</div>
        <div class="item-card-qty">Cost: 🪙 ${it.cost}</div>
        <button class="item-buy-btn" data-shop-id="${it.id}" ${player.coins < it.cost ? "disabled" : ""}>Buy</button>
      </div>
    `).join("");

    $$("[data-shop-id]").forEach((btn) => {
      btn.addEventListener("click", () => buyItem(btn.dataset.shopId));
    });
  }

  function buyItem(id) {
    const item = SHOP_ITEMS.find((i) => i.id === id);
    if (!item || player.coins < item.cost) return;
    player.coins -= item.cost;
    SFX.coin();

    if (id === "potion") player.inventory.potions += 1;
    else if (id === "elixir") player.inventory.elixirs += 1;
    else if (id === "atk_gem") player.stats.attack += 3;
    else if (id === "def_gem") player.stats.defense += 3;

    toast(`Purchased ${item.name}!`);
    if (player.coins >= 500) unlockAchievement("rich");
    persistPlayer();
    renderInventory();
  }

  // =====================================================================
  // PROFILE SCREEN
  // =====================================================================
  function renderProfile() {
    $("#profile-icon").textContent = getCharacterIcon();
    $("#profile-name").textContent = player.name;
    $("#profile-class").textContent = `${player.className} · ${getCharacterDef().name}`;
    $("#profile-level").textContent = `Level ${player.level}`;
    $("#profile-xp-text").textContent = `${player.xp}/${player.xpToNext} XP`;
    $("#profile-xp-fill").style.width = Math.min(100, (player.xp / player.xpToNext) * 100) + "%";

    $("#profile-stats-grid").innerHTML = `
      <div class="profile-stat-chip"><span>HP</span><span>${player.stats.maxHp}</span></div>
      <div class="profile-stat-chip"><span>Attack</span><span>${player.stats.attack}</span></div>
      <div class="profile-stat-chip"><span>Defense</span><span>${player.stats.defense}</span></div>
      <div class="profile-stat-chip"><span>Speed</span><span>${player.stats.speed}</span></div>
    `;

    $("#profile-wins").textContent = `Wins: ${player.wins}`;
    $("#profile-losses").textContent = `Losses: ${player.losses}`;
    $("#profile-coins").textContent = `🪙 ${player.coins}`;

    $("#achievements-list").innerHTML = ACHIEVEMENTS.map((a) => {
      const unlocked = player.achievements.includes(a.id);
      return `<div class="achievement-row ${unlocked ? "" : "locked"}">
        <span class="ach-icon">${unlocked ? a.icon : "🔒"}</span>
        <span><b>${a.name}</b><small>${a.desc}</small></span>
      </div>`;
    }).join("");
  }

  async function saveProgress() {
    await persistPlayer();
    toast("Progress saved!");
  }

  function resetProgress() {
    if (!confirm("Reset all progress? This cannot be undone.")) return;
    Local.clear();
    player = null;
    selectedCharacter = null;
    $("#hero-name-input").value = "";
    showScreen("screen-home");
    refreshHomeHint();
    toast("Progress reset. Farewell, hero.");
  }

  // =====================================================================
  // LEADERBOARD
  // =====================================================================
  async function renderLeaderboard() {
    const body = $("#leaderboard-body");
    const empty = $("#leaderboard-empty");
    body.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--text-faint)">Loading…</td></tr>`;

    let rows = await API.getLeaderboard();

    if (!rows) {
      // Offline fallback: show just the local hero, if any.
      rows = player ? [{ name: player.name, className: player.className, level: player.level, wins: player.wins, coins: player.coins, stage: player.stage }] : [];
    }

    if (!rows.length) {
      body.innerHTML = "";
      empty.classList.remove("hidden");
      return;
    }
    empty.classList.add("hidden");
    body.innerHTML = rows.map((r, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${r.name}</td>
        <td>${r.className}</td>
        <td>${r.level}</td>
        <td>${r.wins}</td>
        <td>${r.stage}</td>
      </tr>
    `).join("");
  }

  // =====================================================================
  // DAILY REWARD
  // =====================================================================
  function claimDailyReward() {
    if (!player) {
      toast("Create a hero first!");
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const text = $("#daily-reward-text");

    if (player.lastDailyReward === today) {
      text.textContent = "You've already claimed today's reward. Come back tomorrow!";
    } else {
      const coinReward = 50;
      const potionReward = 1;
      player.coins += coinReward;
      player.inventory.potions += potionReward;
      player.lastDailyReward = today;
      text.textContent = `You received 🪙 ${coinReward} coins and a Health Potion!`;
      SFX.coin();
      persistPlayer();
    }
    $("#daily-reward-overlay").classList.remove("hidden");
  }

  // =====================================================================
  // PERSISTENCE
  // =====================================================================
  async function persistPlayer() {
    if (!player) return;
    Local.save(player);
    if (player.id && !String(player.id).startsWith("local_")) {
      await API.savePlayer(player.id, player);
    }
  }

  async function continueJourney() {
    const saved = Local.load();
    if (!saved) { toast("No saved hero found. Start a New Adventure!"); return; }
    player = saved;
    // Try to sync latest from server if we have a real id.
    if (player.id && !String(player.id).startsWith("local_")) {
      const fresh = await API.loadPlayer(player.id);
      if (fresh) player = fresh;
    }
    goToMap();
  }

  // =====================================================================
  // NAVIGATION WIRING
  // =====================================================================
  function wireNav() {
    $$("[data-nav]").forEach((el) => {
      el.addEventListener("click", () => {
        SFX.click();
        const target = el.dataset.nav;
        if (target === "screen-inventory") renderInventory();
        if (target === "screen-profile") renderProfile();
        if (target === "screen-leaderboard") renderLeaderboard();
        if (target === "screen-character-select") buildCharacterGrid();
        showScreen(target);
      });
    });

    $$("[data-action]").forEach((el) => {
      el.addEventListener("click", () => {
        const action = el.dataset.action;
        if (action === "continue") continueJourney();
        if (action === "daily-reward") claimDailyReward();
        if (action === "flee-battle") fleeBattle();
      });
    });

    $$("[data-battle-action]").forEach((el) => {
      el.addEventListener("click", () => handlePlayerAction(el.dataset.battleAction));
    });

    $("#hero-name-input").addEventListener("input", (e) => {
      $("#btn-confirm-character").disabled = !selectedCharacter || !e.target.value.trim();
    });
    $("#btn-confirm-character").addEventListener("click", confirmCharacter);

    $("#btn-mute").addEventListener("click", () => {
      const muted = SFX.toggleMute();
      $("#btn-mute").textContent = muted ? "🔇" : "🔊";
    });

    $("#btn-result-continue").addEventListener("click", closeBattleResult);
    $("#btn-close-daily").addEventListener("click", () => $("#daily-reward-overlay").classList.add("hidden"));

    $("#btn-save-progress").addEventListener("click", saveProgress);
    $("#btn-reset-progress").addEventListener("click", resetProgress);
  }

  // =====================================================================
  // INIT
  // =====================================================================
  document.addEventListener("DOMContentLoaded", () => {
    wireNav();
    runLoadingSequence();
  });
})();
