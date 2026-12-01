// Ashenvale — tuning numbers. One place for every magic number so the
// judge's outline and the game itself agree on what things cost.
export const CONFIG = {
  tile: 32, // world tile size in px
  worldTiles: 48, // island is 48 x 48 tiles
  viewW: 1280,
  viewH: 800,

  dayLength: 90, // seconds for one full day/night cycle
  dawnStart: 0.0, // cycle position 0.0-1.0: 0-0.5 day, 0.5-1.0 night
  nightStart: 0.5,

  playerSpeed: 210, // px per second
  playerAccel: 1400,
  playerRadius: 14,
  playerMaxHealth: 100,
  playerMaxHunger: 100,

  hungerDrainDay: 0.55, // hunger per second
  hungerDrainNight: 1.1,
  starveDrain: 2.0, // health per second at 0 hunger
  campfireHeal: 3.0, // health per second near a lit campfire
  berryFood: 22, // hunger restored by one berry
  wolfBite: 12, // health lost per wolf bite
  wolfBiteCooldown: 0.9, // seconds between bites

  gatherRange: 70, // px reach for chop/mine/pick
  gatherDamage: 1, // hits per click
  treeHp: 3,
  rockHp: 4,
  bushHp: 2,
  bushRegrowDawn: true,

  costs: {
    campfire: { wood: 3, stone: 2 },
    wall: { wood: 4 },
    torch: { wood: 1, fibre: 1 },
  },
  campfireLight: 190, // light radius px
  torchLight: 150,
  lanternLight: 150, // player's own lantern at night
  wolfKeepAway: 110, // wolves will not close nearer than this to a campfire

  wolfSpeedDay: 55,
  wolfSpeedNight: 165,
  wolfHp: 30,
  wolfSpawnNight: 3, // wolves alive at night (plus one per night survived)
  wolfAttackDamage: 1, // placeholder, bite uses wolfBite
  axeDamage: 10, // player attack damage per click on a wolf
};
