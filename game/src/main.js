// Ashenvale — boot + game loop + state machine.
// Title -> playing -> dead (R restarts). Day/night clock, spawning, scoring.
import { CONFIG } from "./config.js";
import { generateWorld } from "./world.js";
import { createPlayer, movePlayer, tickVitals, gatherAt, attackAt, craft, eatBerry } from "./player.js";
import { spawnNightWolves, tickWolf, reapWolves, nightRng } from "./creatures.js";
import { render } from "./render.js";
import { createInput } from "./input.js";
import { createAudio } from "./audio.js";
import { applyShot } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
canvas.width = CONFIG.viewW;
canvas.height = CONFIG.viewH;

const seed = 20261201;
const world = generateWorld(seed);
const player = createPlayer(world.spawn.x, world.spawn.y);
const input = createInput(canvas);
const audio = createAudio();
input.attach();

const game = {
  state: "title", // title | playing | dead
  world,
  player,
  wolves: [],
  cycle: 0.15, // position in the day: 0-0.5 day, 0.5-1 night
  day: 1,
  camera: { x: 0, y: 0 },
  particles: [],
  floats: [],
  toast: "",
  toastLife: 0,
  time: 0,
  nightSpawned: false,
  dawned: false,
};

function say(msg, seconds = 2.5) {
  game.toast = msg;
  game.toastLife = seconds;
}

function addFloats(events) {
  for (const e of events) {
    if (e.text) game.floats.push({ text: e.text, x: e.x, y: e.y, color: e.color || "#fff", life: 1.2, maxLife: 1.2 });
    if (e.sound === "growl") audio.growl();
    if (e.sound === "bite") audio.bite();
    if (e.sound === "kill") audio.kill();
  }
}

function resetGame() {
  const w = generateWorld(seed + game.day * 7);
  game.world.tiles = w.tiles;
  game.world.nodes = w.nodes;
  game.world.spawn = w.spawn;
  const p = createPlayer(w.spawn.x, w.spawn.y);
  Object.assign(player, p);
  game.wolves = [];
  game.cycle = 0.15;
  game.day = 1;
  game.particles = [];
  game.floats = [];
  game.nightSpawned = false;
  game.dawned = false;
  game.state = "playing";
  say("Day 1 — gather wood and stone before dark", 3);
}

// Staged screenshot states (?shot=...): same update/render path, fixed setup.
const params = new URLSearchParams(window.location.search);
const shot = params.get("shot");
if (shot) {
  game.state = "playing";
  applyShot(game, shot);
  say("", 0);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;

  if (game.state === "title") {
    if (input.pressed["enter"] || input.mouse.clicked) {
      game.state = "playing";
      say("Day 1 — gather wood and stone before dark", 3);
    }
  } else if (game.state === "playing" && !player.dead) {
    // --- Day/night clock ---
    const prevCycle = game.cycle;
    game.cycle += dt / CONFIG.dayLength;
    if (game.cycle >= 1) {
      game.cycle -= 1;
      game.day++;
      player.nights++;
      game.nightSpawned = false;
      game.dawned = false;
      world.regrowBerries();
      audio.dawn();
      say(`Dawn of day ${game.day} — berries regrew`, 3);
    }
    const isNight = game.cycle >= CONFIG.nightStart;
    // Night falls: spawn the wolves once.
    if (isNight && !game.nightSpawned) {
      game.nightSpawned = true;
      const rng = nightRng(seed, game.day);
      game.wolves.push(...spawnNightWolves(world, player, game.day, rng));
      say("Night falls — the wolves are hunting", 3);
    }
    if (prevCycle < CONFIG.nightStart && game.cycle >= CONFIG.nightStart) {
      say("Night falls — stay near the fire", 2.5);
    }

    // --- Input: move, gather/attack, craft, eat ---
    movePlayer(player, world, input.keys, dt);
    if (input.pressed["1"]) player.hotbar = 0;
    if (input.pressed["2"]) player.hotbar = 1;
    if (input.pressed["3"]) player.hotbar = 2;
    if (input.pressed["4"]) player.hotbar = 3;
    if (input.pressed["c"]) {
      const r = craft(player, "campfire");
      say(r.msg, 2);
      if (r.ok) audio.craft();
    }
    if (input.pressed["v"]) {
      const r = craft(player, "wall");
      say(r.msg, 2);
      if (r.ok) audio.craft();
    }
    if (input.pressed["t"]) {
      const r = craft(player, "torch");
      say(r.msg, 2);
      if (r.ok) audio.craft();
    }
    if (input.pressed["f"]) {
      const r = eatBerry(player);
      say(r.msg, 2);
      if (r.ok) audio.eat();
    }
    if (input.pressed["e"]) {
      // E: pick up from the nearest bush by hand (same as clicking it).
      const near = world.nodes.find((n) => Math.hypot(n.x - player.x, n.y - player.y) < CONFIG.gatherRange);
      if (near) addFloats(gatherAt(player, world, near.x, near.y));
    }
    if (input.mouse.clicked) {
      const wx = input.mouse.clickX + game.camera.x;
      const wy = input.mouse.clickY + game.camera.y;
      const wolfNear = game.wolves.some((w) => Math.hypot(w.x - wx, w.y - wy) < CONFIG.gatherRange + 20);
      if (wolfNear) {
        addFloats(attackAt(player, game.wolves, wx, wy));
        audio.chop();
      } else {
        const ev = gatherAt(player, world, wx, wy);
        addFloats(ev);
        if (ev.length) audio.chop();
      }
    }
    if (input.pressed["r"] && player.dead) resetGame();

    // --- Wolves ---
    for (const w of game.wolves) addFloats(tickWolf(w, player, world, isNight, dt));
    addFloats(reapWolves(player, game.wolves));

    // --- Vitals ---
    addFloats(tickVitals(player, isNight, dt));
    if (player.dead) game.state = "dead";

    // --- Camera follows the player ---
    const tx = Math.max(0, Math.min(player.x - CONFIG.viewW / 2, world.size * CONFIG.tile - CONFIG.viewW));
    const ty = Math.max(0, Math.min(player.y - CONFIG.viewH / 2, world.size * CONFIG.tile - CONFIG.viewH));
    game.camera.x += (tx - game.camera.x) * Math.min(1, dt * 5);
    game.camera.y += (ty - game.camera.y) * Math.min(1, dt * 5);

    // --- Ash particles drift ---
    if (Math.random() < dt * 20) {
      game.particles.push({
        x: game.camera.x + Math.random() * CONFIG.viewW,
        y: game.camera.y + Math.random() * CONFIG.viewH,
        vy: 12 + Math.random() * 20,
        life: 3,
      });
    }
    for (let i = game.particles.length - 1; i >= 0; i--) {
      const p = game.particles[i];
      p.y += p.vy * dt;
      p.x += Math.sin(game.time + i) * 8 * dt;
      p.life -= dt;
      if (p.life <= 0) game.particles.splice(i, 1);
    }
    for (let i = game.floats.length - 1; i >= 0; i--) {
      game.floats[i].life -= dt;
      if (game.floats[i].life <= 0) game.floats.splice(i, 1);
    }
    if (game.toastLife > 0) game.toastLife -= dt;
  } else if (game.state === "dead") {
    if (input.pressed["r"]) resetGame();
  }

  // Mouse position in world coordinates (for the click handler above).
  input.mouse.worldX = input.mouse.x + game.camera.x;
  input.mouse.worldY = input.mouse.y + game.camera.y;

  render(ctx, game);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
