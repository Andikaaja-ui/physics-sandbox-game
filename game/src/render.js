// Runtuh! — canvas renderer: sky, sun, clouds, hills, ground, parts, particles.
// One clear job: draw the world. No simulation or input here.

import { MATERIALS, WORLD } from './config.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let clouds = [
    { x: 120, y: 90, s: 1.1, v: 0.12 },
    { x: 520, y: 60, s: 0.8, v: 0.09 },
    { x: 900, y: 110, s: 1.3, v: 0.07 },
    { x: 1120, y: 70, s: 0.9, v: 0.11 },
  ];

  function drawSky(t) {
    const g = ctx.createLinearGradient(0, 0, 0, WORLD.height);
    g.addColorStop(0, '#6fb1e0');
    g.addColorStop(0.55, '#a8d0ea');
    g.addColorStop(1, '#e8f3d8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);

    // Sun with rays.
    ctx.save();
    ctx.translate(1100, 100);
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,77,.55)';
    ctx.lineWidth = 5;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + t * 0.0002;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 52, Math.sin(a) * 52);
      ctx.lineTo(Math.cos(a) * 66, Math.sin(a) * 66);
      ctx.stroke();
    }
    ctx.restore();

    // Drifting clouds.
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    for (const c of clouds) {
      c.x += c.v;
      if (c.x > WORLD.width + 120) c.x = -120;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 52 * c.s, 18 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x - 30 * c.s, c.y + 6, 30 * c.s, 13 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + 32 * c.s, c.y + 5, 32 * c.s, 14 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rolling hills.
    ctx.fillStyle = '#7fae6e';
    ctx.beginPath();
    ctx.moveTo(0, WORLD.groundY);
    ctx.quadraticCurveTo(320, 520, 640, WORLD.groundY - 8);
    ctx.quadraticCurveTo(960, 540, 1280, WORLD.groundY - 4);
    ctx.lineTo(1280, WORLD.groundY);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6a9c5c';
    ctx.beginPath();
    ctx.moveTo(0, WORLD.groundY);
    ctx.quadraticCurveTo(420, 570, 900, WORLD.groundY - 2);
    ctx.quadraticCurveTo(1120, 580, 1280, WORLD.groundY);
    ctx.lineTo(1280, WORLD.groundY);
    ctx.closePath(); ctx.fill();
  }

  function drawGround() {
    const g = ctx.createLinearGradient(0, WORLD.groundY, 0, WORLD.height);
    g.addColorStop(0, '#8a6b45');
    g.addColorStop(0.15, '#6e5233');
    g.addColorStop(1, '#4c3a24');
    ctx.fillStyle = g;
    ctx.fillRect(0, WORLD.groundY, WORLD.width, WORLD.height - WORLD.groundY);
    // Grass strip.
    ctx.fillStyle = '#5d8f4a';
    ctx.fillRect(0, WORLD.groundY, WORLD.width, 10);
    ctx.fillStyle = '#4a7a3a';
    for (let x = 8; x < WORLD.width; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x, WORLD.groundY + 10);
      ctx.lineTo(x + 4, WORLD.groundY - 4);
      ctx.lineTo(x + 8, WORLD.groundY + 10);
      ctx.closePath(); ctx.fill();
    }
  }

  function drawStick(s) {
    const mat = MATERIALS[s.material];
    const g = ctx.createLinearGradient(s.a.x, s.a.y, s.b.x, s.b.y);
    g.addColorStop(0, mat.color);
    g.addColorStop(1, mat.dark);
    ctx.strokeStyle = g;
    ctx.lineWidth = s.width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s.a.x, s.a.y);
    ctx.lineTo(s.b.x, s.b.y);
    ctx.stroke();
    // Wood grain / steel shine line.
    ctx.strokeStyle = 'rgba(255,255,255,.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(s.a.x, s.a.y - s.width * 0.22);
    ctx.lineTo(s.b.x, s.b.y - s.width * 0.22);
    ctx.stroke();
  }

  function drawBall(b) {
    const p = b.point;
    const mat = MATERIALS[b.material];
    const g = ctx.createRadialGradient(p.x - b.r * 0.3, p.y - b.r * 0.3, b.r * 0.1, p.x, p.y, b.r);
    g.addColorStop(0, mat.color);
    g.addColorStop(1, mat.dark);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, b.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.beginPath(); ctx.arc(p.x - b.r * 0.35, p.y - b.r * 0.35, b.r * 0.22, 0, Math.PI * 2); ctx.fill();
  }

  function drawGhost(ghost, material) {
    if (!ghost) return;
    const mat = MATERIALS[material];
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = mat.color;
    ctx.fillStyle = mat.color;
    ctx.setLineDash([6, 5]);
    if (ghost.kind === 'plank') {
      const dx = Math.cos(ghost.angle) * 48, dy = Math.sin(ghost.angle) * 48;
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(ghost.x - dx, ghost.y - dy); ctx.lineTo(ghost.x + dx, ghost.y + dy); ctx.stroke();
    } else if (ghost.kind === 'box') {
      ctx.lineWidth = 3;
      ctx.strokeRect(ghost.x - 26, ghost.y - 26, 52, 52);
    } else if (ghost.kind === 'ball') {
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(ghost.x, ghost.y, 18, 0, Math.PI * 2); ctx.stroke();
    } else if (ghost.kind === 'wreck') {
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(ghost.x, 90); ctx.lineTo(ghost.x, ghost.y); ctx.stroke();
      ctx.beginPath(); ctx.arc(ghost.x, ghost.y, 26, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  function draw(world, input, t) {
    ctx.save();
    if (world.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
    }
    drawSky(t);
    drawGround();
    for (const s of world.sticks) if (!s.broken) drawStick(s);
    for (const p of world.points) {
      if (p.pinned) {
        ctx.fillStyle = '#3a2c18';
        ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.fill();
      }
    }
    for (const b of world.balls) drawBall(b);
    // Dust particles.
    for (const pt of world.particles) {
      ctx.globalAlpha = Math.max(0, pt.life);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawGhost(input.ghost, input.material);
    ctx.restore();
  }

  return { draw };
}
