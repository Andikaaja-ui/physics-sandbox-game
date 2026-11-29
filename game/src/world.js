// Runtuh! — world builders: planks, boxes, balls, cranes, vehicles, towers, bridges.
// One clear job: turn player intent into points and sticks in the physics world.

import { WORLD } from './config.js';
import { addBall, addPoint, addStick } from './physics.js';

export function makePlank(world, x, y, angle, material, length = 96) {
  const dx = Math.cos(angle) * length / 2;
  const dy = Math.sin(angle) * length / 2;
  const a = addPoint(world, x - dx, y - dy, { mass: 1.2 });
  const b = addPoint(world, x + dx, y + dy, { mass: 1.2 });
  addStick(world, a, b, { material, width: 8 });
  return { a, b };
}

export function makeBox(world, x, y, size, material) {
  const h = size / 2;
  const tl = addPoint(world, x - h, y - h, { mass: 1.4 });
  const tr = addPoint(world, x + h, y - h, { mass: 1.4 });
  const br = addPoint(world, x + h, y + h, { mass: 1.4 });
  const bl = addPoint(world, x - h, y + h, { mass: 1.4 });
  addStick(world, tl, tr, { material, width: 7 });
  addStick(world, tr, br, { material, width: 7 });
  addStick(world, br, bl, { material, width: 7 });
  addStick(world, bl, tl, { material, width: 7 });
  addStick(world, tl, br, { material, width: 4 });
  addStick(world, tr, bl, { material, width: 4 });
  return { tl, tr, br, bl };
}

export function makeWreckingBall(world, x, topY, material = 'steel') {
  // Crane: pinned anchor at the top, chain of sticks down to a heavy steel ball.
  const anchor = addPoint(world, x, topY, { pinned: true });
  let prev = anchor;
  const links = 6;
  const step = 26;
  for (let i = 1; i <= links; i++) {
    const p = addPoint(world, x, topY + i * step, { mass: 1, chain: true });
    addStick(world, prev, p, { material: 'steel', width: 3 });
    prev = p;
  }
  const ball = addBall(world, x, topY + links * step + 26, 26, material);
  addStick(world, prev, ball, { material: 'steel', width: 4 });
  // Give the ball a starting swing.
  ball.px -= 26;
  return { anchor, ball };
}

export function makeVehicle(world, x, y, material = 'wood') {
  // A little cart: chassis plank + two wheels, ready to roll off a ramp.
  const wheelR = 16;
  const w1 = addBall(world, x - 34, y, wheelR, 'stone');
  const w2 = addBall(world, x + 34, y, wheelR, 'stone');
  const c1 = addPoint(world, x - 40, y - 26, { mass: 1 });
  const c2 = addPoint(world, x + 40, y - 26, { mass: 1 });
  addStick(world, c1, c2, { material, width: 8 });
  addStick(world, c1, w1, { material, width: 4 });
  addStick(world, c2, w2, { material, width: 4 });
  addStick(world, c1, w2, { material, width: 4 });
  addStick(world, c2, w1, { material, width: 4 });
  return { w1, w2, c1, c2 };
}

export function makeTower(world, x, baseY, floors, material = 'wood') {
  // Stacked tower: cross-braced boxes with a truss between floors, plus a
  // plank cap every third floor. Plain stacked boxes drift and topple in a
  // verlet solver (no friction), so the truss sticks make the tower stand
  // as one rigid structure — it still breaks apart when hit hard.
  const size = 46;
  const boxes = [];
  for (let f = 0; f < floors; f++) {
    const y = baseY - f * size - size / 2;
    boxes.push(makeBox(world, x, y, size, material));
    if ((f + 1) % 3 === 0) makePlank(world, x, y - size / 2 - 5, 0, material, size + 24);
  }
  for (let f = 0; f < floors - 1; f++) {
    const lo = boxes[f], hi = boxes[f + 1];
    addStick(world, lo.tl, hi.bl, { material, width: 4 });
    addStick(world, lo.tr, hi.br, { material, width: 4 });
    addStick(world, lo.tl, hi.br, { material, width: 4 });
    addStick(world, lo.tr, hi.bl, { material, width: 4 });
  }
  return floors;
}

export function makeBridge(world, x0, x1, y, material = 'wood') {
  // A plank bridge deck between two stone pillars, over a gap in the ground.
  const pillarL = makeBox(world, x0 - 30, WORLD.groundY - 40, 56, 'stone');
  const pillarR = makeBox(world, x1 + 30, WORLD.groundY - 40, 56, 'stone');
  void pillarL; void pillarR;
  const span = x1 - x0;
  const n = Math.max(3, Math.round(span / 70));
  let prev = null;
  for (let i = 0; i <= n; i++) {
    const x = x0 + (span * i) / n;
    const p = addPoint(world, x, y, { mass: 1 });
    if (prev) addStick(world, prev, p, { material, width: 7 });
    prev = p;
  }
  return { x0, x1, y };
}

export function makeRamp(world, x, y, material = 'wood', rise = 95, run = 190) {
  // A sloped launch ramp for the vehicle.
  const a = addPoint(world, x, y, { pinned: true });
  const b = addPoint(world, x + run, y - rise, { pinned: true });
  const mid = addPoint(world, x + run / 2, y - rise / 2, { pinned: true });
  addStick(world, a, mid, { material, width: 9 });
  addStick(world, mid, b, { material, width: 9 });
  return { a, b };
}

export function clearWorld(world) {
  world.points.length = 0;
  world.sticks.length = 0;
  world.balls.length = 0;
  world.particles.length = 0;
  world.events.length = 0;
  world.shake = 0;
}
