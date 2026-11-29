// Runtuh! — deterministic ?shot= scenes for screenshots.
// One clear job: build a fixed scene per shot name, settle the physics, freeze it.

import { WORLD, makeRng } from './config.js';
import { explode, spawnDust, stepWorld } from './physics.js';
import { clearWorld, makeBox, makeBridge, makePlank, makeRamp, makeTower, makeVehicle, makeWreckingBall } from './world.js';
import { addBall } from './physics.js';

export function shotParams() {
  const q = new URLSearchParams(location.search);
  const shot = q.get('shot');
  if (!shot) return null;
  return { shot, seed: Number(q.get('seed') ?? '1') };
}

// Build the scene for a shot; returns how many physics steps to settle before capture.
export function buildShotScene(world, state, input, name, seed) {
  const rng = makeRng(seed);
  const G = WORLD.groundY;

  if (name === 'start') {
    makeTower(world, 640, G, 10, 'wood');
    makeWreckingBall(world, 300, 90);
    makeBox(world, 950, G - 26, 52, 'stone');
    makeBox(world, 1020, G - 26, 52, 'wood');
    addBall(world, 880, G - 20, 18, 'steel');
    addBall(world, 180, G - 20, 18, 'wood');
    input.tool = 'plank';
    input.ghost = { kind: 'plank', x: 640, y: 300, angle: 0 };
    return 50;
  }

  if (name === 'collapse') {
    makeTower(world, 640, G, 10, 'wood');
    makeBox(world, 500, G - 26, 52, 'stone');
    makeBox(world, 780, G - 26, 52, 'wood');
    // Saw through the base: break most truss sticks of the bottom two
    // floors so the tower folds, then blast the base.
    let i = 0;
    for (const s of world.sticks) {
      const my = (s.a.y + s.b.y) / 2, mx = (s.a.x + s.b.x) / 2;
      if (my > G - 140 && Math.abs(mx - 640) < 40 && i++ % 2 === 0) s.broken = true;
    }
    explode(world, 640, G - 30, 160, 18);
    // Catch it mid-fall, then freeze.
    return 30;
  }

  if (name === 'vehicle') {
    makeRamp(world, 140, G - 10, 'wood', 180, 190);
    const v = makeVehicle(world, 300, G - 210, 'wood');
    makeTower(world, 950, G, 8, 'wood');
    makeBox(world, 1150, G - 26, 52, 'stone');
    // Launch the cart off the end of the ramp: rightward + slightly upward.
    for (const p of [v.w1, v.w2, v.c1, v.c2]) {
      p.px = p.x - 12;
      p.py = p.y + 4;
    }
    void rng;
    return 24;
  }

  if (name === 'build') {
    makeTower(world, 500, G, 5, 'wood');
    makePlank(world, 500, G - 5 * 46 - 28, 0.1, 'steel');
    makeBox(world, 900, G - 26, 52, 'stone');
    addBall(world, 980, G - 20, 18, 'wood');
    input.tool = 'plank';
    input.material = 'steel';
    input.ghost = { kind: 'plank', x: 500, y: G - 5 * 46 - 70, angle: 0.15 };
    void rng;
    return 45;
  }

  return 30;
}

export function settleShot(world, steps, gravityScale = 1) {
  for (let i = 0; i < steps; i++) stepWorld(world, gravityScale);
}

export function maybeShotScene(world, state, input) {
  const params = shotParams();
  if (!params) return false;
  // Shot scenes replace the starter scene; never stack both.
  clearWorld(world);
  const steps = buildShotScene(world, state, input, params.shot, params.seed);
  settleShot(world, steps, state.gravityScale);
  // Fresh dust at the collapse site so the frozen frame shows the impact.
  if (params.shot === 'collapse') {
    spawnDust(world, 640, WORLD.groundY - 50, 'wood', 26);
    spawnDust(world, 560, WORLD.groundY - 30, 'stone', 12);
  }
  state.paused = true;
  return true;
}
