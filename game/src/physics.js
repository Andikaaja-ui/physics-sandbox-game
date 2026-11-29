// Runtuh! — verlet physics engine: points, sticks, gravity, collisions, breaking.
// One clear job: simulate the world. No rendering or input here.

import { WORLD, MATERIALS } from './config.js';

export function createWorld() {
  return {
    points: [],
    sticks: [],
    balls: [],
    particles: [],
    shake: 0,
    time: 0,
    events: [], // {type:'break'|'thud'|'pop', x, y, power} consumed by audio/render
  };
}

export function addPoint(world, x, y, opts = {}) {
  const p = {
    x, y, px: x, py: y,
    r: opts.r ?? 4,
    mass: opts.mass ?? 1,
    pinned: !!opts.pinned,
    ball: !!opts.ball,
    ballR: opts.ballR ?? 0,
  };
  world.points.push(p);
  return p;
}

export function addStick(world, a, b, opts = {}) {
  const mat = MATERIALS[opts.material ?? 'wood'];
  const s = {
    a, b,
    rest: Math.hypot(b.x - a.x, b.y - a.y),
    material: opts.material ?? 'wood',
    breakStrain: mat.breakStrain,
    broken: false,
    width: opts.width ?? 7,
  };
  world.sticks.push(s);
  return s;
}

export function addBall(world, x, y, r, material = 'stone') {
  const mat = MATERIALS[material];
  const p = addPoint(world, x, y, { r: 3, mass: mat.density * r * 0.12, ball: true, ballR: r });
  world.balls.push({ point: p, r, material });
  return p;
}

// Alias used by the input tools (same ball, friendlier name).
export const makeBall = addBall;

function integrate(world, gravity) {
  for (const p of world.points) {
    if (p.pinned) continue;
    const vx = (p.x - p.px) * 0.99;
    const vy = (p.y - p.py) * 0.99;
    p.px = p.x; p.py = p.y;
    p.x += vx;
    p.y += vy + gravity;
  }
}

function satisfySticks(world) {
  for (const s of world.sticks) {
    if (s.broken) continue;
    const a = s.a, b = s.b;
    let dx = b.x - a.x, dy = b.y - a.y;
    const dist = Math.hypot(dx, dy) || 0.0001;
    const diff = (dist - s.rest) / dist;
    const wA = a.pinned ? 0 : 1 / a.mass;
    const wB = b.pinned ? 0 : 1 / b.mass;
    const sum = wA + wB;
    if (sum === 0) continue;
    const ox = dx * diff, oy = dy * diff;
    a.x += ox * (wA / sum); a.y += oy * (wA / sum);
    b.x -= ox * (wB / sum); b.y -= oy * (wB / sum);
  }
}

function collideGroundAndWalls(world) {
  for (const p of world.points) {
    if (p.pinned) continue;
    const r = p.ball ? p.ballR : p.r;
    if (p.y > WORLD.groundY - r) {
      const impact = Math.abs(p.y - p.py);
      if (impact > 4 && world.time % 3 === 0) {
        world.events.push({ type: 'thud', x: p.x, y: WORLD.groundY, power: Math.min(1, impact / 14) });
      }
      p.y = WORLD.groundY - r;
    }
    if (p.x < r) p.x = r;
    if (p.x > WORLD.width - r) p.x = WORLD.width - r;
    if (p.y < r) p.y = r;
  }
}

function collideBalls(world) {
  const balls = world.balls;
  for (let i = 0; i < balls.length; i++) {
    for (let j = i + 1; j < balls.length; j++) {
      const A = balls[i].point, B = balls[j].point;
      const rSum = balls[i].r + balls[j].r;
      let dx = B.x - A.x, dy = B.y - A.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      if (dist < rSum) {
        const push = (rSum - dist) / 2;
        dx /= dist; dy /= dist;
        if (!A.pinned) { A.x -= dx * push; A.y -= dy * push; }
        if (!B.pinned) { B.x += dx * push; B.y += dy * push; }
      }
    }
  }
  // Ball vs plank/box points: push points out of balls.
  for (const b of balls) {
    for (const p of world.points) {
      if (p === b.point || p.pinned) continue;
      const dx = p.x - b.point.x, dy = p.y - b.point.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      const min = b.r + p.r;
      if (dist < min) {
        const push = min - dist;
        p.x += (dx / dist) * push;
        p.y += (dy / dist) * push;
      }
    }
  }
}

function checkBreaks(world) {
  for (const s of world.sticks) {
    if (s.broken) continue;
    const dist = Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y);
    const strain = Math.abs(dist - s.rest) / s.rest;
    if (strain > s.breakStrain) {
      s.broken = true;
      const mx = (s.a.x + s.b.x) / 2, my = (s.a.y + s.b.y) / 2;
      world.events.push({ type: 'break', x: mx, y: my, power: 0.8 });
      spawnDust(world, mx, my, s.material, 10);
    }
  }
}

export function spawnDust(world, x, y, material, n = 8) {
  const mat = MATERIALS[material] ?? MATERIALS.wood;
  for (let i = 0; i < n; i++) {
    world.particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 4,
      vy: (Math.random() - 0.7) * 3,
      life: 1, decay: 0.02 + Math.random() * 0.03,
      size: 2 + Math.random() * 4,
      color: mat.dark,
    });
  }
}

export function explode(world, x, y, radius = 130, power = 14) {
  for (const p of world.points) {
    if (p.pinned) continue;
    const dx = p.x - x, dy = p.y - y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < radius) {
      const f = (1 - dist / radius) * power;
      p.px -= (dx / dist) * f;
      p.py -= (dy / dist) * f - 2;
    }
  }
  world.events.push({ type: 'pop', x, y, power: 1 });
  spawnDust(world, x, y, 'wood', 26);
  world.shake = Math.max(world.shake, 10);
}

export function earthquake(world, strength = 6) {
  for (const p of world.points) {
    if (p.pinned) continue;
    p.px -= (Math.random() - 0.5) * strength;
  }
  world.shake = Math.max(world.shake, 12);
  world.events.push({ type: 'pop', x: WORLD.width / 2, y: WORLD.groundY, power: 0.7 });
}

export function stepWorld(world, gravityScale = 1) {
  world.time++;
  const g = WORLD.gravity * gravityScale;
  integrate(world, g);
  for (let i = 0; i < WORLD.iterations; i++) {
    satisfySticks(world);
    collideGroundAndWalls(world);
    collideBalls(world);
  }
  checkBreaks(world);
  if (world.shake > 0) world.shake *= 0.88;
  for (const pt of world.particles) {
    pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.12; pt.life -= pt.decay;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0 && pt.y < WORLD.groundY);
}

export function countIntactSticks(world) {
  return world.sticks.filter((s) => !s.broken).length;
}

export function towerHeight(world) {
  let top = WORLD.groundY;
  for (const p of world.points) {
    // Only structural parts count: not balls, not the crane chain.
    if (p.pinned || p.ball || p.chain) continue;
    if (p.y < top) top = p.y;
  }
  return Math.max(0, (WORLD.groundY - top) / 28); // ~28 px = 1 m
}
