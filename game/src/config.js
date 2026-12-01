// Harbour Lights — tuning, palette and names. One place for every number the
// rest of the game reads, so a balance change is one edit here, not a hunt.
export const STEP = 1 / 60;
export const FIELD = { width: 1280, height: 800 };
export const BEST_KEY = 'harbour-lights-best';

// One art direction: dusk harbour. Indigo sky, warm amber lamp glow, teal
// water, neon pink/cyan accents. Every sprite is drawn in these colours.
export const PALETTE = {
  skyTop: '#1b1740',
  skyMid: '#3a2a63',
  skyLow: '#7a3d5e',
  waterTop: '#17384a',
  waterDeep: '#0a1f33',
  pier: '#241a2e',
  pierEdge: '#4a3560',
  lampGlow: '#ffb347',
  lampCore: '#ffe9a8',
  neonPink: '#ff5d8f',
  neonCyan: '#4de8e0',
  foam: '#bfe8e2',
  hull: '#ffd166',
  danger: '#ff3b30',
  ink: '#120a24',
};

// The keeper and her skiff.
export const KEEPER = {
  name: 'Mira Sol',
  title: 'Lampkeeper of Lantern Bay',
  skiff: 'Firefly',
  speed: 430,
  width: 64,
  height: 30,
  fireRate: 0.16,
  boltSpeed: 780,
  startLives: 3,
  startLamps: 5,
};

// Every foe kind: a name, a one-line behaviour, its look and its numbers.
export const FOES = {
  snuffer: {
    name: 'Snuffer',
    kind: 'gloombat',
    behaviour: 'Dives straight at the nearest lit lamp.',
    hp: 1, speed: 150, score: 100, radius: 18, colour: '#2a1b4d', eye: '#ff5d8f',
  },
  clinger: {
    name: 'Clinger',
    kind: 'drift mine',
    behaviour: 'Drifts down and bobs; spikes out when shot at.',
    hp: 2, speed: 55, score: 150, radius: 20, colour: '#3d2b1f', eye: '#ffb347',
  },
  squawker: {
    name: 'Squawker',
    kind: 'storm crow',
    behaviour: 'Swoops in sine waves and caws before it dives.',
    hp: 1, speed: 210, score: 200, radius: 16, colour: '#14243d', eye: '#4de8e0',
  },
  douser: {
    name: 'Douser',
    kind: 'ink squid',
    behaviour: 'Hovers high and spits ink blobs at the lamps.',
    hp: 2, speed: 70, score: 250, radius: 22, colour: '#1d1038', eye: '#c77dff',
  },
  wrecker: {
    name: 'Wrecker',
    kind: 'rust crab',
    behaviour: 'Crawls the pier, armoured; only its belly is soft.',
    hp: 3, speed: 40, score: 300, radius: 24, colour: '#4a2c14', eye: '#ff3b30',
  },
  murk: {
    name: 'Old Murk',
    kind: 'the Fog King',
    behaviour: 'The fog itself. Swallows lamps whole unless driven off.',
    hp: 60, speed: 70, score: 5000, radius: 90, colour: '#0d0a1e', eye: '#ffe9a8',
  },
};

// Waves 1-8: which foes, how many, how fast the pattern escalates.
export const WAVES = [
  { foes: { snuffer: 8 }, interval: 1.4, speed: 1.0, label: 'First dark' },
  { foes: { snuffer: 10, clinger: 4 }, interval: 1.2, speed: 1.05, label: 'Mines in the mist' },
  { foes: { snuffer: 10, clinger: 6, squawker: 6 }, interval: 1.05, speed: 1.12, label: 'Crows over the pier' },
  { foes: { snuffer: 12, clinger: 6, squawker: 8, douser: 4 }, interval: 0.95, speed: 1.2, label: 'Ink on the water' },
  { foes: { snuffer: 12, clinger: 8, squawker: 10, douser: 6, wrecker: 4 }, interval: 0.85, speed: 1.28, label: 'Crabs on the boards' },
  { foes: { snuffer: 14, clinger: 8, squawker: 12, douser: 8, wrecker: 6 }, interval: 0.75, speed: 1.36, label: 'The tide turns' },
  { foes: { snuffer: 16, clinger: 10, squawker: 14, douser: 8, wrecker: 8 }, interval: 0.65, speed: 1.45, label: 'Storm over Lantern Bay' },
  { foes: { murk: 1, snuffer: 10, squawker: 8 }, interval: 0.8, speed: 1.5, label: 'OLD MURK RISES' },
];

// Upgrades offered between waves: 6 in the book, pick 1 after each wave.
export const UPGRADES = [
  { id: 'twin', name: 'Twin Lanterns', text: 'Fire two bolts at once.', apply: (s) => { s.shots = 2; } },
  { id: 'wide', name: 'Wide Beam', text: 'Bolts fly wider and hit harder.', apply: (s) => { s.boltDamage += 1; s.boltWidth += 6; } },
  { id: 'swift', name: 'Swift Skiff', text: 'Firefly answers 25% faster.', apply: (s) => { s.fireRate *= 0.75; s.speed *= 1.15; } },
  { id: 'mender', name: 'Lamp Mender', text: 'Relight one dark lamp, now.', apply: (s) => { s.lamps = Math.min(5, s.lamps + 1); } },
  { id: 'magnet', name: 'Gull Magnet', text: 'Near misses pay double and feed the combo.', apply: (s) => { s.nearMissBonus *= 2; } },
  { id: 'hull', name: 'Iron Hull', text: 'One extra life for the Firefly.', apply: (s) => { s.lives += 1; } },
];

// Feats the end screen counts: 20 in the book, earned by play.
export const FEATS = [
  'First light', 'Ten sunk', 'Fifty sunk', 'Hundred sunk', 'Combo x4', 'Combo x8',
  'Five near misses', 'Point-blank hero', 'Wave 4 cleared', 'Wave 8 cleared',
  'Old Murk driven off', 'No lamp lost', 'Three upgrades', 'All six upgrades',
  '1,000 points', '5,000 points', '10,000 points', '25,000 points',
  'Perfect wave', 'Lampkeeper legend',
];
