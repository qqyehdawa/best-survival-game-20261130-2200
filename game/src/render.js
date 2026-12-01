// Ashenvale — all drawing: the island, its creatures and structures,
// the day/night light, and the HUD. Flat colours, no borrowed art.
import { CONFIG } from "./config.js";
import { TILE } from "./world.js";
import { ITEM_LABEL } from "./player.js";

const TILE_COLOR = {
  [TILE.WATER]: "#2b6cb0",
  [TILE.GRASS]: "#5da24a",
  [TILE.FOREST]: "#4a7d3c",
  [TILE.ROCK]: "#8a8f7a",
  [TILE.POND]: "#3d8bc2",
};

function bar(ctx, x, y, w, h, frac, fill, bg = "rgba(0,0,0,0.55)") {
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, Math.max(0, frac))), h - 2);
}

export function render(ctx, game) {
  const { world, player, wolves, cycle, camera, particles, floats, time } = game;
  const W = CONFIG.viewW;
  const H = CONFIG.viewH;
  ctx.save();
  // Screen shake on bite.
  if (player.shake > 0) {
    ctx.translate((Math.random() - 0.5) * player.shake * 8, (Math.random() - 0.5) * player.shake * 8);
  }
  const isNight = cycle >= CONFIG.nightStart;

  // --- Tiles (only the visible ones) ---
  const x0 = Math.max(0, Math.floor(camera.x / CONFIG.tile));
  const y0 = Math.max(0, Math.floor(camera.y / CONFIG.tile));
  const x1 = Math.min(world.size - 1, Math.ceil((camera.x + W) / CONFIG.tile));
  const y1 = Math.min(world.size - 1, Math.ceil((camera.y + H) / CONFIG.tile));
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const t = world.tiles[ty * world.size + tx];
      ctx.fillStyle = TILE_COLOR[t];
      ctx.fillRect(tx * CONFIG.tile - camera.x, ty * CONFIG.tile - camera.y, CONFIG.tile, CONFIG.tile);
      // Speckles so grass reads as ground, not a flat sheet.
      if (t === TILE.GRASS || t === TILE.FOREST) {
        ctx.fillStyle = "rgba(0,0,0,0.10)";
        ctx.fillRect(tx * CONFIG.tile - camera.x + 7, ty * CONFIG.tile - camera.y + 9, 3, 3);
        ctx.fillRect(tx * CONFIG.tile - camera.x + 20, ty * CONFIG.tile - camera.y + 22, 3, 3);
      }
    }
  }

  // --- Resource nodes ---
  for (const nd of world.nodes) {
    const sx = nd.x - camera.x;
    const sy = nd.y - camera.y;
    if (sx < -40 || sy < -40 || sx > W + 40 || sy > H + 40) continue;
    if (nd.kind === "tree") {
      ctx.fillStyle = "#6b4423";
      ctx.fillRect(sx - 4, sy - 2, 8, 16);
      ctx.fillStyle = "#2f6b2a";
      ctx.beginPath();
      ctx.arc(sx, sy - 12, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#3c8a34";
      ctx.beginPath();
      ctx.arc(sx - 5, sy - 16, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (nd.kind === "rock") {
      ctx.fillStyle = "#9aa0a6";
      ctx.beginPath();
      ctx.arc(sx, sy + 2, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#c7ccd1";
      ctx.beginPath();
      ctx.arc(sx - 4, sy - 2, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (nd.kind === "bush") {
      ctx.fillStyle = "#7a4a8a";
      for (const [ox, oy] of [[-7, 2], [0, -3], [7, 2], [-3, 5], [4, 6]]) {
        ctx.beginPath();
        ctx.arc(sx + ox, sy + oy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#3f7a34";
      ctx.beginPath();
      ctx.arc(sx, sy + 6, 10, 0, Math.PI);
      ctx.fill();
    }
    // Node hit points, once damaged.
    if (nd.hp < nd.maxHp) bar(ctx, sx - 14, sy - 32, 28, 5, nd.hp / nd.maxHp, "#ffd27a");
  }

  // --- Structures ---
  for (const s of player.structures) {
    const sx = s.x - camera.x;
    const sy = s.y - camera.y;
    if (s.kind === "campfire") {
      ctx.fillStyle = "#6b6f75";
      ctx.beginPath();
      ctx.arc(sx, sy + 6, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#8a5a2b";
      ctx.fillRect(sx - 10, sy + 2, 20, 5);
      ctx.fillStyle = "#ff9d2e";
      ctx.beginPath();
      ctx.moveTo(sx, sy - 18 - Math.sin(time * 6) * 3);
      ctx.lineTo(sx - 7, sy + 2);
      ctx.lineTo(sx + 7, sy + 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffe08a";
      ctx.beginPath();
      ctx.arc(sx, sy - 2, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (s.kind === "wall") {
      ctx.fillStyle = "#7a5230";
      ctx.fillRect(sx - 16, sy - 12, 32, 24);
      ctx.fillStyle = "#9c6b3f";
      ctx.fillRect(sx - 16, sy - 12, 32, 6);
      ctx.fillRect(sx - 16, sy + 6, 32, 6);
    }
  }

  // --- Wolves (dark body, red eyes, health bar) ---
  for (const w of wolves) {
    const sx = w.x - camera.x;
    const sy = w.y - camera.y;
    if (sx < -50 || sy < -50 || sx > W + 50 || sy > H + 50) continue;
    ctx.fillStyle = "#23232e";
    ctx.beginPath();
    ctx.ellipse(sx, sy, 18, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx + 14, sy - 6, 8, 0, Math.PI * 2);
    ctx.fill();
    // Ears.
    ctx.beginPath();
    ctx.moveTo(sx + 9, sy - 12);
    ctx.lineTo(sx + 12, sy - 20);
    ctx.lineTo(sx + 16, sy - 12);
    ctx.closePath();
    ctx.fill();
    // Red eyes — the telegraph.
    ctx.fillStyle = "#ff2e2e";
    ctx.beginPath();
    ctx.arc(sx + 16, sy - 8, 2.2, 0, Math.PI * 2);
    ctx.arc(sx + 11, sy - 8, 2.2, 0, Math.PI * 2);
    ctx.fill();
    if (w.hp < w.maxHp) bar(ctx, sx - 16, sy - 30, 32, 5, w.hp / w.maxHp, "#ff5a4e");
  }

  // --- Player: cloak + lantern glow ---
  const px = player.x - camera.x;
  const py = player.y - camera.y;
  ctx.fillStyle = "#3b6ea5";
  ctx.beginPath();
  ctx.arc(px, py, CONFIG.playerRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e8dcc3";
  ctx.beginPath();
  ctx.arc(px, py - 3, 8, 0, Math.PI * 2);
  ctx.fill();
  // Facing tick.
  ctx.strokeStyle = "#e8dcc3";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px + player.faceX * 20, py + player.faceY * 20);
  ctx.stroke();
  // Lantern dot.
  ctx.fillStyle = "#ffe08a";
  ctx.beginPath();
  ctx.arc(px + player.faceX * 16, py + player.faceY * 16, 4, 0, Math.PI * 2);
  ctx.fill();

  // --- Particles (drifting ash) ---
  ctx.fillStyle = "rgba(255,220,160,0.5)";
  for (const p of particles) {
    const sx = p.x - camera.x;
    const sy = p.y - camera.y;
    if (sx < 0 || sy < 0 || sx > W || sy > H) continue;
    ctx.fillRect(sx, sy, 2, 2);
  }

  // --- Floating texts ---
  ctx.font = "bold 14px sans-serif";
  ctx.textAlign = "center";
  for (const f of floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x - camera.x, f.y - camera.y - (f.maxLife - f.life) * 18);
  }
  ctx.globalAlpha = 1;

  // --- Day/night light ---
  if (isNight) {
    const nightFrac = (cycle - CONFIG.nightStart) / (1 - CONFIG.nightStart);
    const dark = 0.25 + 0.55 * Math.sin(Math.min(1, nightFrac) * Math.PI);
    ctx.fillStyle = `rgba(8,12,40,${dark.toFixed(2)})`;
    ctx.fillRect(0, 0, W, H);
    // Cut holes of warm light: lantern + campfires + torch.
    ctx.globalCompositeOperation = "destination-out";
    const hole = (x, y, r) => {
      const g = ctx.createRadialGradient(x, y, 4, x, y, r);
      g.addColorStop(0, "rgba(0,0,0,0.95)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };
    hole(px, py, CONFIG.lanternLight);
    for (const s of player.structures) {
      if (s.kind === "campfire") hole(s.x - camera.x, s.y - camera.y, CONFIG.campfireLight);
    }
    if (player.torchLit) hole(px, py, CONFIG.torchLight);
    ctx.globalCompositeOperation = "source-over";
  } else {
    // Warm daylight tint + sun dial position.
    ctx.fillStyle = "rgba(255,214,120,0.05)";
    ctx.fillRect(0, 0, W, H);
  }

  // --- HUD ---
  ctx.textAlign = "left";
  ctx.font = "bold 15px sans-serif";
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillRect(12, 12, 250, 74);
  ctx.fillStyle = "#fff";
  ctx.fillText(`Day ${game.day}  ${isNight ? "Night" : "Day"}`, 22, 34);
  ctx.fillStyle = "#ff8a7a";
  ctx.fillText("HP", 22, 56);
  bar(ctx, 52, 44, 150, 12, player.health / CONFIG.playerMaxHealth, "#ff5a4e");
  ctx.fillStyle = "#ffd27a";
  ctx.fillText("Food", 22, 78);
  bar(ctx, 52, 66, 150, 12, player.hunger / CONFIG.playerMaxHunger, "#ffb03a");
  // Sun/moon dial.
  const dialX = 240;
  const dialY = 34;
  ctx.strokeStyle = "#fff";
  ctx.beginPath();
  ctx.arc(dialX, dialY, 13, 0, Math.PI * 2);
  ctx.stroke();
  const ang = cycle * Math.PI * 2 - Math.PI / 2;
  ctx.fillStyle = isNight ? "#dfe6ff" : "#ffd94d";
  ctx.beginPath();
  ctx.arc(dialX + Math.cos(ang) * 13, dialY + Math.sin(ang) * 13, 5, 0, Math.PI * 2);
  ctx.fill();

  // Hotbar + inventory.
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillRect(12, H - 56, 430, 44);
  const slots = ["wood", "stone", "fibre", "berries"];
  slots.forEach((kind, i) => {
    const x = 22 + i * 104;
    ctx.fillStyle = player.hotbar === i ? "#ffe08a" : "#fff";
    ctx.font = `${player.hotbar === i ? "bold" : "normal"} 14px sans-serif`;
    ctx.fillText(`${i + 1} ${ITEM_LABEL[kind]}: ${player.inventory[kind]}`, x, H - 38);
  });
  ctx.fillStyle = "#fff";
  ctx.font = "13px sans-serif";
  ctx.fillText(`Torch: ${player.inventory.torch}   Walls: ${player.structures.filter((s) => s.kind === "wall").length}   Nights: ${player.nights}   Kills: ${player.kills}`, 22, H - 20);

  // Crafting hint line.
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  const hint = "WASD move · Click gather/attack · E pick up · C craft campfire (3 wood + 2 stone) · V wall (4 wood) · T torch (1 wood + 1 fibre) · F eat berry";
  ctx.fillRect(12, H - 100, ctx.measureText(hint).width + 20, 24);
  ctx.fillStyle = "#fff";
  ctx.font = "12px sans-serif";
  ctx.fillText(hint, 22, H - 84);

  // Message toast.
  if (game.toast && game.toastLife > 0) {
    ctx.globalAlpha = Math.min(1, game.toastLife);
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    const tw = ctx.measureText(game.toast).width + 28;
    ctx.fillRect(W / 2 - tw / 2, 92, tw, 30);
    ctx.fillStyle = "#ffe08a";
    ctx.fillText(game.toast, W / 2, 113);
    ctx.globalAlpha = 1;
    ctx.textAlign = "left";
  }

  // Death screen.
  if (player.dead) {
    ctx.fillStyle = "rgba(10,10,18,0.78)";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 44px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("You did not survive the night", W / 2, H / 2 - 30);
    ctx.font = "22px sans-serif";
    ctx.fillText(`You survived ${player.nights} night${player.nights === 1 ? "" : "s"} · ${player.structures.length} structures built · ${player.kills} wolves slain`, W / 2, H / 2 + 12);
    ctx.fillStyle = "#ffe08a";
    ctx.fillText("Press R to try again", W / 2, H / 2 + 52);
    ctx.textAlign = "left";
  }

  // Title screen.
  if (game.state === "title") {
    ctx.fillStyle = "rgba(10,16,10,0.72)";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#ffe08a";
    ctx.font = "bold 64px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("ASHENVALE", W / 2, H / 2 - 70);
    ctx.fillStyle = "#fff";
    ctx.font = "20px sans-serif";
    ctx.fillText("A tiny survival game: gather by day, build a fire, survive the wolves by night.", W / 2, H / 2 - 28);
    ctx.font = "16px sans-serif";
    ctx.fillText("WASD to move · Click to chop, mine and pick · C campfire · V wall · T torch · F eat a berry", W / 2, H / 2 + 8);
    ctx.fillStyle = "#ffe08a";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText("Press Enter or click to begin", W / 2, H / 2 + 52);
    ctx.textAlign = "left";
  }
  ctx.restore();
}
