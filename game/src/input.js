// Runtuh! — mouse + keyboard input: tools, ghost preview, grab/drag, erase, bomb.
// One clear job: translate pointer events into world edits.

import { WORLD } from './config.js';
import { explode, makeBall, spawnDust } from './physics.js';
import { makeBox, makePlank, makeWreckingBall } from './world.js';

export function createInput(canvas, world, state) {
  const input = {
    tool: 'grab',
    material: 'wood',
    angle: 0,
    mouse: { x: 0, y: 0, down: false },
    dragStart: null,
    grabbed: null,
    ghost: null,
  };

  function toWorld(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * WORLD.width,
      y: ((e.clientY - rect.top) / rect.height) * WORLD.height,
    };
  }

  function nearestPoint(x, y, maxDist = 30) {
    let best = null, bestD = maxDist;
    for (const p of world.points) {
      if (p.pinned) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  function nearestStick(x, y, maxDist = 22) {
    let best = null, bestD = maxDist;
    for (const s of world.sticks) {
      if (s.broken) continue;
      const mx = (s.a.x + s.b.x) / 2, my = (s.a.y + s.b.y) / 2;
      const d = Math.hypot(mx - x, my - y);
      if (d < bestD) { bestD = d; best = s; }
    }
    return best;
  }

  function placeAt(x, y) {
    const mat = input.material;
    if (input.tool === 'plank') {
      makePlank(world, x, y, input.angle, mat);
      state.score += 5;
    } else if (input.tool === 'box') {
      makeBox(world, x, y, 52, mat);
      state.score += 8;
    } else if (input.tool === 'ball') {
      makeBall(world, x, y, 18, mat);
      state.score += 3;
    } else if (input.tool === 'wreck') {
      makeWreckingBall(world, x, 90);
      state.score += 5;
    } else if (input.tool === 'bomb') {
      explode(world, x, y);
    } else if (input.tool === 'erase') {
      const s = nearestStick(x, y, 30);
      if (s) {
        s.broken = true;
        spawnDust(world, (s.a.x + s.b.x) / 2, (s.a.y + s.b.y) / 2, s.material, 8);
      }
      const p = nearestPoint(x, y, 26);
      if (p) {
        for (const st of world.sticks) {
          if (st.a === p || st.b === p) st.broken = true;
        }
      }
    }
  }

  canvas.addEventListener('pointerdown', (e) => {
    const { x, y } = toWorld(e);
    input.mouse = { x, y, down: true };
    if (input.tool === 'grab') {
      input.grabbed = nearestPoint(x, y);
      input.dragStart = { x, y };
    } else {
      placeAt(x, y);
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    const { x, y } = toWorld(e);
    input.mouse = { x, y, down: input.mouse.down };
    if (input.tool === 'grab' && input.grabbed) {
      const p = input.grabbed;
      p.px = p.x; p.py = p.y;
      p.x = x; p.y = y;
    }
    if (input.tool === 'plank') input.ghost = { kind: 'plank', x, y, angle: input.angle };
    else if (input.tool === 'box') input.ghost = { kind: 'box', x, y };
    else if (input.tool === 'ball') input.ghost = { kind: 'ball', x, y };
    else if (input.tool === 'wreck') input.ghost = { kind: 'wreck', x, y };
    else input.ghost = null;
  });

  canvas.addEventListener('pointerup', () => {
    input.mouse.down = false;
    input.grabbed = null;
    input.dragStart = null;
  });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    input.angle += (e.deltaY > 0 ? 1 : -1) * 0.12;
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    const keys = { 1: 'plank', 2: 'box', 3: 'ball', 4: 'wreck', 5: 'bomb', 6: 'erase' };
    if (keys[e.key]) state.setTool(keys[e.key]);
    if (e.key === 'g' || e.key === 'G') state.setTool('grab');
    if (e.key === ' ') { e.preventDefault(); state.togglePause(); }
    if (e.key === 'r' || e.key === 'R') state.reset();
  });

  return input;
}
