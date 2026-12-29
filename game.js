const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const TILE = 16;

const keys = {};
addEventListener("keydown", e => { keys[e.code] = true; if (e.code === "KeyR") resetGame(); });
addEventListener("keyup", e => { keys[e.code] = false; });

let score = 0, coins = 0, timeLeft = 400, timerAcc = 0, camX = 0, dead = false, win = false;
let tiles = [], enemies = [], items = [], fireballs = [];
const player = { x: 32, y: 140, w: 12, h: 14, vx: 0, vy: 0, big: false, grounded: false, dir: 1 };

function loadLevel(idx = 0) {
  const lvl = LEVELS[idx];
  tiles = []; enemies = []; items = []; fireballs = [];
  dead = false; win = false; camX = 0; timeLeft = 400; timerAcc = 0;
  player.x = 32; player.y = 120; player.vx = 0; player.vy = 0; player.big = false; player.h = 14;

  lvl.grid.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      const x = c * TILE, y = r * TILE;
      if (ch === "#" || ch === "B" || ch === "?" || ch === "M" || ch === "P" || ch === "|" || ch === "F") {
        tiles.push({ x, y, w: TILE, h: TILE, type: ch, used: false });
      } else if (ch === "G") {
        enemies.push({ x, y, w: 14, h: 14, vx: -0.6, vy: 0, alive: true });
      }
    }
  });
}

function resetGame() { score = 0; coins = 0; loadLevel(0); }

function aabb(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function solidAt(t) { return "#B?MP|".includes(t.type); }

function update() {
  if (dead || win) return;
  timerAcc += 1 / 60;
  if (timerAcc >= 1) { timerAcc -= 1; timeLeft = Math.max(0, timeLeft - 1); if (!timeLeft) die(); }

  const left = keys.ArrowLeft || keys.KeyA;
  const right = keys.ArrowRight || keys.KeyD;
  const jump = keys.Space || keys.ArrowUp || keys.KeyW;

  if (left) { player.vx = Math.max(player.vx - 0.25, -2.2); player.dir = -1; }
  else if (right) { player.vx = Math.min(player.vx + 0.25, 2.2); player.dir = 1; }
  else player.vx *= 0.82;

  if (jump && player.grounded) { player.vy = -5.4; player.grounded = false; SFX.jump(); }
  player.vy = Math.min(player.vy + 0.28, 6.5);

  // Horizontal
  player.x += player.vx;
  if (player.x < camX) player.x = camX;
  for (const t of tiles) {
    if (!solidAt(t)) continue;
    if (aabb(player, t)) {
      if (player.vx > 0) player.x = t.x - player.w;
      else if (player.vx < 0) player.x = t.x + t.w;
      player.vx = 0;
    }
  }

  // Vertical
  player.y += player.vy;
  player.grounded = false;
  for (const t of tiles) {
    if (!solidAt(t)) continue;
    if (aabb(player, t)) {
      if (player.vy > 0) { player.y = t.y - player.h; player.vy = 0; player.grounded = true; }
      else if (player.vy < 0) { player.y = t.y + t.h; player.vy = 0; hitBlock(t); }
    }
  }

  if (player.y > canvas.height + 24) die();
  camX = Math.max(camX, player.x - 90);

  // Flag check
  for (const t of tiles) {
    if (t.type === "F" && aabb(player, t)) { win = true; score += 1000; SFX.powerup(); }
  }

  // Items
  for (const it of items) {
    if (!it.active) continue;
    it.vy = Math.min(it.vy + 0.25, 5);
    it.x += it.vx; it.y += it.vy;
    for (const t of tiles) {
      if (solidAt(t) && aabb(it, t)) {
        if (it.vy > 0) { it.y = t.y - it.h; it.vy = 0; }
      }
    }
    if (aabb(player, it)) {
      it.active = false;
      player.big = true; player.h = 18; player.y -= 4;
      score += 500; SFX.powerup();
    }
  }

  // Enemies
  for (const e of enemies) {
    if (!e.alive) continue;
    e.vy = Math.min(e.vy + 0.25, 6);
    e.x += e.vx;
    for (const t of tiles) {
      if (solidAt(t) && aabb(e, t)) { e.x -= e.vx; e.vx *= -1; break; }
    }
    e.y += e.vy;
    for (const t of tiles) {
      if (solidAt(t) && aabb(e, t)) { if (e.vy > 0) { e.y = t.y - e.h; e.vy = 0; } }
    }
    if (aabb(player, e)) {
      if (player.vy > 0 && player.y + player.h - player.vy <= e.y + 5) {
        e.alive = false; player.vy = -4; score += 100; SFX.stomp();
      } else if (player.big) {
        player.big = false; player.h = 14; e.alive = false; SFX.bump();
      } else die();
    }
  }

  document.getElementById("score").textContent = String(score).padStart(6, "0");
  document.getElementById("coins").textContent = String(coins).padStart(2, "0");
  document.getElementById("time").textContent = String(timeLeft).padStart(3, "0");
}

function hitBlock(t) {
  if (t.used) return;
  if (t.type === "?") {
    t.used = true; coins++; score += 200; SFX.coin();
  } else if (t.type === "M") {
    t.used = true; items.push({ x: t.x, y: t.y - TILE, w: 14, h: 14, vx: 1.1, vy: 0, active: true });
    SFX.powerup();
  } else if (t.type === "B" && player.big) {
    t.type = " "; score += 50; SFX.bump();
  } else {
    SFX.bump();
  }
}

function die() { dead = true; SFX.die(); }

function draw() {
  ctx.fillStyle = LEVELS[0].sky;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.translate(-Math.floor(camX), 0);

  for (const t of tiles) {
    if (t.type === "#") { ctx.fillStyle = "#c84c0c"; ctx.fillRect(t.x, t.y, TILE, TILE); }
    else if (t.type === "B") { ctx.fillStyle = "#b85c28"; ctx.fillRect(t.x, t.y, TILE, TILE); ctx.strokeStyle = "#f8b878"; ctx.strokeRect(t.x + 1, t.y + 1, TILE - 2, TILE - 2); }
    else if (t.type === "?" || t.type === "M") { ctx.fillStyle = t.used ? "#886644" : "#f8b800"; ctx.fillRect(t.x, t.y, TILE, TILE); }
    else if (t.type === "P" || t.type === "|") { ctx.fillStyle = "#00a800"; ctx.fillRect(t.x, t.y, TILE, TILE); }
    else if (t.type === "F") { ctx.fillStyle = "#fff"; ctx.fillRect(t.x + 6, t.y, 4, TILE * 5); ctx.fillStyle = "#00a800"; ctx.fillRect(t.x + 10, t.y + 4, 12, 10); }
  }

  for (const it of items) if (it.active) { ctx.fillStyle = "#e52521"; ctx.fillRect(it.x, it.y, it.w, it.h); }
  for (const e of enemies) if (e.alive) { ctx.fillStyle = "#8b4513"; ctx.fillRect(e.x, e.y, e.w, e.h); }

  ctx.fillStyle = player.big ? "#ff5500" : "#e52521";
  ctx.fillRect(player.x, player.y, player.w, player.h);

  ctx.restore();

  if (dead || win) {
    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#fff";
    ctx.font = "16px monospace";
    ctx.fillText(win ? "COURSE CLEAR!" : "GAME OVER (R)", 48, 120);
  }
}

function loop() { update(); draw(); requestAnimationFrame(loop); }
loadLevel(0);
loop();