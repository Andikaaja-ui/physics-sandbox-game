// Runtuh! — entry point: wires physics, rendering, input, audio and missions.
// One clear job: own the game loop and the DOM controls.

import { WORLD } from './config.js';
import { countIntactSticks, createWorld, earthquake, stepWorld, towerHeight } from './physics.js';
import { clearWorld, makeBox, makeBridge, makeTower, makeWreckingBall } from './world.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createMissions } from './missions.js';
import { maybeShotScene } from './shots.js';

const canvas = document.getElementById('game');
const world = createWorld();
const renderer = createRenderer(canvas);
const audio = createAudio();

const toastEl = document.getElementById('toast');
let toastTimer = 0;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.style.display = 'none'; }, 2600);
}

const state = {
  score: 0,
  paused: false,
  gravityScale: 1,
  material: 'wood',
  bridgeDrops: null,
  toast,
  setTool(tool) {
    input.tool = tool;
    document.querySelectorAll('.tool').forEach((b) => b.classList.toggle('active', b.dataset.tool === tool));
  },
  setMaterial(mat) {
    state.material = mat;
    input.material = mat;
    document.querySelectorAll('.mat').forEach((b) => b.classList.toggle('active', b.dataset.mat === mat));
  },
  togglePause() {
    state.paused = !state.paused;
    document.getElementById('btn-pause').textContent = state.paused ? '▶ Lanjut' : '⏸ Jeda';
  },
  reset() {
    clearWorld(world);
    buildStarterScene();
    state.score = 0;
    toast('Dunia direset — bangun lagi!');
  },
};

const input = createInput(canvas, world, state);
const missions = createMissions(world, state);

function buildStarterScene() {
  makeTower(world, 640, WORLD.groundY, 6, 'wood');
  makeWreckingBall(world, 300, 90);
  makeBox(world, 950, WORLD.groundY - 26, 52, 'stone');
  makeBox(world, 1020, WORLD.groundY - 26, 52, 'wood');
  makeBridge(world, 520, 760, 560, 'wood');
}

function wireDom() {
  document.querySelectorAll('.tool').forEach((b) => {
    b.addEventListener('click', () => state.setTool(b.dataset.tool));
  });
  document.querySelectorAll('.mat').forEach((b) => {
    b.addEventListener('click', () => state.setMaterial(b.dataset.mat));
  });
  document.getElementById('btn-pause').addEventListener('click', () => state.togglePause());
  document.getElementById('btn-reset').addEventListener('click', () => state.reset());
  document.getElementById('btn-quake').addEventListener('click', () => earthquake(world, 7));
  document.getElementById('btn-tower').addEventListener('click', () => makeTower(world, 640, WORLD.groundY, 10, 'wood'));
  document.getElementById('btn-bridge').addEventListener('click', () => makeBridge(world, 520, 760, 560, 'wood'));
  const g = document.getElementById('gravity');
  g.addEventListener('input', () => {
    state.gravityScale = Number(g.value) / 10;
    document.getElementById('gravity-val').textContent = state.gravityScale.toFixed(1) + '×';
  });
  document.getElementById('sound').addEventListener('change', (e) => audio.setEnabled(e.target.checked));
  canvas.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  missions.renderPanel(document.getElementById('missions'));
}

function updateStats() {
  document.getElementById('stat-score').textContent = state.score;
  document.getElementById('stat-height').textContent = towerHeight(world).toFixed(1) + ' m';
  const total = world.sticks.length;
  const intact = countIntactSticks(world);
  document.getElementById('stat-stable').textContent = total ? Math.round((intact / total) * 100) + '%' : '100%';
  document.getElementById('stat-parts').textContent = world.points.length + world.sticks.length;
  const stars = missions.totalStars();
  document.getElementById('stat-stars').textContent = '★'.repeat(stars) + '☆'.repeat(9 - stars);
}

let frame = 0;
function loop(t) {
  if (!state.paused) {
    stepWorld(world, state.gravityScale);
    missions.update(1);
    const events = world.events.splice(0, world.events.length);
    for (const ev of events.slice(0, 4)) audio.playEvent(ev);
  }
  renderer.draw(world, input, t);
  if (frame % 10 === 0) updateStats();
  frame++;
  requestAnimationFrame(loop);
}

wireDom();
buildStarterScene();
const isShot = maybeShotScene(world, state, input);
updateStats();
renderer.draw(world, input, 0);
if (isShot) window.__shotReady = true;
requestAnimationFrame(loop);
window.__game = { world, state, input };
