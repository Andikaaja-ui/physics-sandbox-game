// Runtuh! — shared constants: world size, materials, tools and mission text.
// One clear job: every tunable number lives here so the other files stay readable.

export const WORLD = {
  width: 1280,
  height: 720,
  groundY: 640,
  gravity: 0.5,
  iterations: 3,
};

export const MATERIALS = {
  wood: {
    label: 'Kayu',
    color: '#b07a3f',
    dark: '#7d5426',
    density: 1.0,
    breakStrain: 0.18,
    stiffness: 1.0,
  },
  steel: {
    label: 'Baja',
    color: '#8fa3b5',
    dark: '#5d7080',
    density: 1.8,
    breakStrain: 0.42,
    stiffness: 1.0,
  },
  stone: {
    label: 'Batu',
    color: '#9a938a',
    dark: '#6e6862',
    density: 2.6,
    breakStrain: 0.12,
    stiffness: 1.0,
  },
};

export const TOOLS = ['grab', 'plank', 'box', 'ball', 'wreck', 'bomb', 'erase'];

export const MISSIONS = [
  {
    id: 'tower',
    title: 'Menara 10 Lantai',
    text: 'Susun 10 lantai menjadi menara setinggi minimal 4 meter tanpa runtuh.',
    target: 10,
  },
  {
    id: 'bridge',
    title: 'Jembatan Tahan 3 Bola',
    text: 'Bangun jembatan di atas jurang, lalu jatuhkan 3 bola ke atasnya tanpa patah.',
    target: 3,
  },
  {
    id: 'smash',
    title: 'Runtuhkan dengan 1 Bola Penghancur',
    text: 'Hancurkan menara contoh sampai lebih dari separuh baloknya jatuh.',
    target: 1,
  },
];

// Seeded RNG (mulberry32) so ?shot= scenes are deterministic.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
