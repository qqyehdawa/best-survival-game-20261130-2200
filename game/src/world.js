// Ashenvale — the island: tile grid, resource nodes, berry regrowth.
// Tiles: 0 water (edge), 1 grass, 2 forest floor, 3 rock ground, 4 pond.
import { CONFIG } from "./config.js";
import { mulberry32, int } from "./random.js";

export const TILE = { WATER: 0, GRASS: 1, FOREST: 2, ROCK: 3, POND: 4 };

// A resource node the player can gather from.
export function makeNode(kind, tx, ty, hp) {
  return { kind, tx, ty, hp, maxHp: hp, x: tx * CONFIG.tile + CONFIG.tile / 2, y: ty * CONFIG.tile + CONFIG.tile / 2 };
}

export function generateWorld(seed) {
  const rng = mulberry32(seed);
  const n = CONFIG.worldTiles;
  const tiles = new Uint8Array(n * n);
  const nodes = [];
  const at = (x, y) => tiles[y * n + x];

  // Base grass, water rim, a couple of ponds.
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const edge = Math.min(x, y, n - 1 - x, n - 1 - y);
      if (edge === 0) tiles[y * n + x] = TILE.WATER;
      else if (edge === 1 && rng() < 0.35) tiles[y * n + x] = TILE.WATER;
      else tiles[y * n + x] = TILE.GRASS;
    }
  }
  for (let p = 0; p < 3; p++) {
    const cx = int(rng, 8, n - 9);
    const cy = int(rng, 8, n - 9);
    const r = int(rng, 2, 4);
    for (let y = cy - r; y <= cy + r; y++) {
      for (let x = cx - r; x <= cx + r; x++) {
        if (x > 1 && y > 1 && x < n - 2 && y < n - 2 && (x - cx) ** 2 + (y - cy) ** 2 <= r * r) {
          tiles[y * n + x] = TILE.POND;
        }
      }
    }
  }

  // Forest patches, rock clusters, berry bushes — only on grass.
  const scatter = (count, tile, nodeKind, hp) => {
    let placed = 0;
    let guard = 0;
    while (placed < count && guard++ < count * 40) {
      const x = int(rng, 3, n - 4);
      const y = int(rng, 3, n - 4);
      if (at(x, y) !== TILE.GRASS) continue;
      if (nodes.some((nd) => nd.tx === x && nd.ty === y)) continue;
      tiles[y * n + x] = tile;
      if (nodeKind) nodes.push(makeNode(nodeKind, x, y, hp));
      placed++;
    }
  };
  scatter(46, TILE.FOREST, "tree", CONFIG.treeHp);
  scatter(20, TILE.ROCK, "rock", CONFIG.rockHp);
  scatter(16, TILE.GRASS, "bush", CONFIG.bushHp);

  // Player starts near the middle on grass.
  let sx = Math.floor(n / 2);
  let sy = Math.floor(n / 2);
  while (at(sx, sy) !== TILE.GRASS) sx++;
  return {
    seed,
    tiles,
    nodes,
    size: n,
    spawn: { x: sx * CONFIG.tile + CONFIG.tile / 2, y: sy * CONFIG.tile + CONFIG.tile / 2 },
    tileAtPx(px, py) {
      const tx = Math.floor(px / CONFIG.tile);
      const ty = Math.floor(py / CONFIG.tile);
      if (tx < 0 || ty < 0 || tx >= n || ty >= n) return TILE.WATER;
      return tiles[ty * n + tx];
    },
    isWalkable(px, py) {
      const t = this.tileAtPx(px, py);
      return t === TILE.GRASS || t === TILE.FOREST || t === TILE.ROCK;
    },
    // Berry bushes grow their berries back at dawn.
    regrowBerries() {
      let grown = 0;
      for (const nd of nodes) {
        if (nd.kind === "bush" && nd.hp < nd.maxHp) {
          nd.hp = nd.maxHp;
          grown++;
        }
      }
      return grown;
    },
  };
}
