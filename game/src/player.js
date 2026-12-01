// Ashenvale — the wanderer: movement, health/hunger, inventory,
// gathering and crafting. Pure state + rules; rendering lives in render.js.
import { CONFIG } from "./config.js";

export const ITEMS = ["wood", "stone", "fibre", "berries", "torch"];
export const ITEM_LABEL = { wood: "Wood", stone: "Stone", fibre: "Fibre", berries: "Berries", torch: "Torch" };

export function createPlayer(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    faceX: 0, faceY: 1, // facing direction (unit-ish)
    health: CONFIG.playerMaxHealth,
    hunger: CONFIG.playerMaxHunger,
    inventory: { wood: 0, stone: 0, fibre: 0, berries: 0, torch: 0 },
    hotbar: 0, // selected hotbar slot 0-3 (wood, stone, fibre, berries)
    torchLit: false,
    structures: [], // { kind: 'campfire'|'wall', x, y }
    nights: 0,
    kills: 0,
    gathered: 0,
    shake: 0,
    dead: false,
  };
}

export function addItem(player, kind, n = 1) {
  if (kind in player.inventory) player.inventory[kind] += n;
}

export function hasCost(player, cost) {
  return Object.entries(cost).every(([k, v]) => (player.inventory[k] || 0) >= v);
}

export function payCost(player, cost) {
  for (const [k, v] of Object.entries(cost)) player.inventory[k] -= v;
}

// Move with acceleration; blocked by water and by walls.
export function movePlayer(player, world, keys, dt) {
  let ax = 0;
  let ay = 0;
  if (keys.left) ax -= 1;
  if (keys.right) ax += 1;
  if (keys.up) ay -= 1;
  if (keys.down) ay += 1;
  const len = Math.hypot(ax, ay);
  if (len > 0) {
    ax /= len;
    ay /= len;
    player.faceX = ax;
    player.faceY = ay;
  }
  player.vx += ax * CONFIG.playerAccel * dt;
  player.vy += ay * CONFIG.playerAccel * dt;
  // Friction.
  const damp = Math.pow(0.0001, dt);
  player.vx *= damp;
  player.vy *= damp;
  const sp = Math.hypot(player.vx, player.vy);
  if (sp > CONFIG.playerSpeed) {
    player.vx = (player.vx / sp) * CONFIG.playerSpeed;
    player.vy = (player.vy / sp) * CONFIG.playerSpeed;
  }
  const tryMove = (nx, ny) => {
    const r = CONFIG.playerRadius;
    if (!world.isWalkable(nx - r, ny - r) || !world.isWalkable(nx + r, ny - r) ||
        !world.isWalkable(nx - r, ny + r) || !world.isWalkable(nx + r, ny + r)) return false;
    for (const s of player.structures) {
      if (s.kind === "wall" && Math.abs(nx - s.x) < 26 && Math.abs(ny - s.y) < 26) return false;
    }
    return true;
  };
  const nx = player.x + player.vx * dt;
  if (tryMove(nx, player.y)) player.x = nx; else player.vx = 0;
  const ny = player.y + player.vy * dt;
  if (tryMove(player.x, ny)) player.y = ny; else player.vy = 0;
}

// Hunger drains (faster at night); starving drains health; a lit campfire
// nearby slowly heals. Returns a list of floating-text events.
export function tickVitals(player, isNight, dt) {
  const events = [];
  player.hunger -= (isNight ? CONFIG.hungerDrainNight : CONFIG.hungerDrainDay) * dt;
  if (player.hunger <= 0) {
    player.hunger = 0;
    player.health -= CONFIG.starveDrain * dt;
    if (Math.random() < dt * 0.5) events.push({ text: "Starving!", x: player.x, y: player.y - 24, color: "#ff6b5e" });
  }
  const nearFire = player.structures.some(
    (s) => s.kind === "campfire" && Math.hypot(s.x - player.x, s.y - player.y) < CONFIG.campfireLight
  );
  if (nearFire && player.health < CONFIG.playerMaxHealth && player.hunger > 0) {
    player.health = Math.min(CONFIG.playerMaxHealth, player.health + CONFIG.campfireHeal * dt);
  }
  if (player.health <= 0) {
    player.health = 0;
    player.dead = true;
  }
  if (player.shake > 0) player.shake = Math.max(0, player.shake - dt * 3);
  return events;
}

// Gather the nearest node within reach in the click direction.
// Returns floating-text events (or a "too far" hint).
export function gatherAt(player, world, wx, wy) {
  const dx = wx - player.x;
  const dy = wy - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist > CONFIG.gatherRange + 30) {
    return [{ text: "Too far", x: player.x, y: player.y - 24, color: "#cfd6dd" }];
  }
  let best = null;
  let bestD = Infinity;
  for (const nd of world.nodes) {
    const d = Math.hypot(nd.x - wx, nd.y - wy);
    if (d < bestD) { bestD = d; best = nd; }
  }
  if (!best || bestD > 60) return [];
  best.hp -= CONFIG.gatherDamage;
  const events = [];
  if (best.kind === "tree") {
    addItem(player, "wood", 1);
    events.push({ text: "+1 Wood", x: best.x, y: best.y - 20, color: "#ffd27a" });
  } else if (best.kind === "rock") {
    addItem(player, "stone", 1);
    events.push({ text: "+1 Stone", x: best.x, y: best.y - 20, color: "#cfd6dd" });
  } else if (best.kind === "bush") {
    addItem(player, "berries", 1);
    addItem(player, "fibre", 1);
    events.push({ text: "+1 Berries  +1 Fibre", x: best.x, y: best.y - 20, color: "#ff9ecf" });
  }
  player.gathered++;
  if (best.hp <= 0) {
    world.nodes.splice(world.nodes.indexOf(best), 1);
    events.push({ text: best.kind === "tree" ? "Tree felled" : best.kind === "rock" ? "Rock mined" : "Bush picked clean", x: best.x, y: best.y - 40, color: "#ffffff" });
  }
  return events;
}

// Attack the nearest wolf within reach. Returns events.
export function attackAt(player, wolves, wx, wy) {
  let best = null;
  let bestD = Infinity;
  for (const w of wolves) {
    const d = Math.hypot(w.x - wx, w.y - wy);
    if (d < bestD) { bestD = d; best = w; }
  }
  if (!best || bestD > CONFIG.gatherRange + 20) return [];
  best.hp -= CONFIG.axeDamage;
  return [{ text: `-${CONFIG.axeDamage}`, x: best.x, y: best.y - 22, color: "#ff8a7a" }];
}

// Craft a structure at the player's feet (campfire / wall) or light a torch.
export function craft(player, kind) {
  const cost = CONFIG.costs[kind];
  if (!cost) return { ok: false, msg: "Nothing to craft" };
  if (!hasCost(player, cost)) {
    const need = Object.entries(cost).map(([k, v]) => `${v} ${ITEM_LABEL[k]}`).join(" + ");
    return { ok: false, msg: `Need ${need}` };
  }
  payCost(player, cost);
  if (kind === "torch") {
    addItem(player, "torch", 1);
    player.torchLit = true;
    return { ok: true, msg: "Torch lit — hold it high" };
  }
  const px = player.x + player.faceX * 44;
  const py = player.y + player.faceY * 44;
  player.structures.push({ kind, x: px, y: py });
  return { ok: true, msg: kind === "campfire" ? "Campfire built — warmth and light" : "Wooden wall raised" };
}

// Eat one berry.
export function eatBerry(player) {
  if (player.inventory.berries <= 0) return { ok: false, msg: "No berries" };
  player.inventory.berries -= 1;
  player.hunger = Math.min(CONFIG.playerMaxHunger, player.hunger + CONFIG.berryFood);
  return { ok: true, msg: `+${CONFIG.berryFood} hunger` };
}
