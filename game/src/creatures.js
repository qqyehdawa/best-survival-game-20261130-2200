// Ashenvale — shade-wolves: lurk at the treeline by day, hunt at night.
// Telegraphed with red eyes; a lit campfire keeps them at a distance.
import { CONFIG } from "./config.js";
import { mulberry32, int } from "./random.js";

export function createWolf(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    hp: CONFIG.wolfHp,
    maxHp: CONFIG.wolfHp,
    biteTimer: 0,
    state: "lurk", // lurk | chase
    growled: false,
  };
}

// Spawn wolves for the night: at the treeline around the player.
export function spawnNightWolves(world, player, nightNumber, rng) {
  const want = CONFIG.wolfSpawnNight + Math.max(0, nightNumber - 1);
  const wolves = [];
  let guard = 0;
  while (wolves.length < want && guard++ < 200) {
    const ang = rng() * Math.PI * 2;
    const dist = 420 + rng() * 260;
    const x = player.x + Math.cos(ang) * dist;
    const y = player.y + Math.sin(ang) * dist;
    if (world.isWalkable(x, y)) wolves.push(createWolf(x, y));
  }
  return wolves;
}

// One wolf step. Returns events (growls, bites).
export function tickWolf(wolf, player, world, isNight, dt) {
  const events = [];
  const dx = player.x - wolf.x;
  const dy = player.y - wolf.y;
  const dist = Math.hypot(dx, dy) || 1;
  const nearFire = player.structures.some(
    (s) => s.kind === "campfire" && Math.hypot(s.x - wolf.x, s.y - wolf.y) < CONFIG.wolfKeepAway
  );

  wolf.state = isNight && dist < 520 ? "chase" : "lurk";
  let speed = isNight ? CONFIG.wolfSpeedNight : CONFIG.wolfSpeedDay;
  if (wolf.state === "lurk") {
    // Drift slowly around the treeline; never rush the player by day.
    const t = Date.now() / 1000;
    wolf.vx = Math.cos(t * 0.4 + wolf.x) * speed * 0.4;
    wolf.vy = Math.sin(t * 0.33 + wolf.y) * speed * 0.4;
    if (dist < 200 && !wolf.growled) {
      wolf.growled = true;
      events.push({ sound: "growl", text: "…growl…", x: wolf.x, y: wolf.y - 26, color: "#ff5a4e" });
    }
  } else {
    if (nearFire) {
      // Circle the firelight's edge instead of charging through it.
      wolf.vx = (-dy / dist) * speed * 0.8;
      wolf.vy = (dx / dist) * speed * 0.8;
    } else {
      wolf.vx = (dx / dist) * speed;
      wolf.vy = (dy / dist) * speed;
    }
    if (dist < 170 && !wolf.growled) {
      wolf.growled = true;
      events.push({ sound: "growl", text: "…growl…", x: wolf.x, y: wolf.y - 26, color: "#ff5a4e" });
    }
  }
  wolf.biteTimer -= dt;
  const nx = wolf.x + wolf.vx * dt;
  const ny = wolf.y + wolf.vy * dt;
  if (world.isWalkable(nx, ny)) {
    wolf.x = nx;
    wolf.y = ny;
  }
  // Bite when close.
  if (dist < 34 && wolf.biteTimer <= 0 && !player.dead) {
    wolf.biteTimer = CONFIG.wolfBiteCooldown;
    player.health -= CONFIG.wolfBite;
    player.shake = 1;
    events.push({ sound: "bite", text: `-${CONFIG.wolfBite} HP`, x: player.x, y: player.y - 26, color: "#ff6b5e" });
    if (player.health <= 0) {
      player.health = 0;
      player.dead = true;
    }
  }
  return events;
}

// Remove dead wolves; each one drops fibre.
export function reapWolves(player, wolves) {
  const events = [];
  for (let i = wolves.length - 1; i >= 0; i--) {
    if (wolves[i].hp <= 0) {
      const w = wolves[i];
      wolves.splice(i, 1);
      player.inventory.fibre += 1;
      player.kills++;
      events.push({ text: "+1 Fibre", x: w.x, y: w.y - 20, color: "#c9f2c7" });
      events.push({ sound: "kill" });
    }
  }
  return events;
}

// A fresh rng for the night's spawns, seeded from the world seed + night.
export function nightRng(seed, nightNumber) {
  return mulberry32((seed ^ (nightNumber * 2654435761)) >>> 0);
}

// Kept for the starter's sake: spawn position helper used by shots.js.
export function randomEdgePoint(rng, world, cx, cy, dist) {
  const ang = rng() * Math.PI * 2;
  return { x: cx + Math.cos(ang) * dist, y: cy + Math.sin(ang) * dist };
}
export { int };
