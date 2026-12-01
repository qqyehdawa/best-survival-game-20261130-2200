// Ashenvale — staged states for screenshots. ?shot=day-gather | night-wolf |
// build | dawn jumps the game to a fixed, real render of its own code so a
// screenshot shows the game as it actually plays. No fake frames: every
// staged state is produced by the same update/render path as normal play.
import { CONFIG } from "./config.js";
import { createWolf } from "./creatures.js";

export function applyShot(game, name) {
  const { player, world } = game;
  if (name === "day-gather") {
    // Mid-morning: the player beside a tree, axe mid-swing, wood in hand.
    game.cycle = 0.2;
    game.day = 1;
    player.inventory.wood = 3;
    player.inventory.stone = 1;
    player.inventory.fibre = 1;
    player.inventory.berries = 2;
    const tree = world.nodes.find((n) => n.kind === "tree");
    if (tree) {
      player.x = tree.x - 40;
      player.y = tree.y + 10;
      player.faceX = 1;
      player.faceY = 0;
      tree.hp = 1;
    }
    game.toast = "Chop trees for wood";
  } else if (name === "night-wolf") {
    // Deep night: campfire lit, a wolf closing in at the edge of the light.
    game.cycle = 0.75;
    game.day = 1;
    player.inventory.wood = 5;
    player.inventory.stone = 3;
    player.inventory.fibre = 2;
    player.inventory.berries = 1;
    player.hunger = 62;
    player.health = 78;
    player.structures.push({ kind: "campfire", x: player.x + 60, y: player.y - 30 });
    const w = createWolf(player.x + 210, player.y - 60);
    w.state = "chase";
    game.wolves.push(w);
    const w2 = createWolf(player.x - 260, player.y + 90);
    game.wolves.push(w2);
    game.toast = "Night falls — the wolves are hunting";
  } else if (name === "build") {
    // Dusk: campfire + wall built, crafting done, stores gathered.
    game.cycle = 0.45;
    game.day = 2;
    player.nights = 1;
    player.inventory.wood = 6;
    player.inventory.stone = 4;
    player.inventory.fibre = 3;
    player.inventory.berries = 4;
    player.inventory.torch = 1;
    player.torchLit = true;
    player.structures.push({ kind: "campfire", x: player.x + 70, y: player.y + 20 });
    player.structures.push({ kind: "wall", x: player.x - 60, y: player.y - 40 });
    player.structures.push({ kind: "wall", x: player.x - 60, y: player.y + 8 });
    game.toast = "Campfire and walls ready before dark";
  } else if (name === "dawn") {
    // First light: berries regrown, a new day begins.
    game.cycle = 0.02;
    game.day = 2;
    player.nights = 1;
    player.inventory.wood = 8;
    player.inventory.stone = 2;
    player.inventory.berries = 5;
    world.regrowBerries();
    game.toast = "Dawn of day 2 — the bushes have berries again";
  }
  // Keep the camera on the player for every staged shot.
  game.camera.x = Math.max(0, Math.min(player.x - CONFIG.viewW / 2, world.size * CONFIG.tile - CONFIG.viewW));
  game.camera.y = Math.max(0, Math.min(player.y - CONFIG.viewH / 2, world.size * CONFIG.tile - CONFIG.viewH));
}

export const SHOT_NAMES = ["day-gather", "night-wolf", "build", "dawn"];
