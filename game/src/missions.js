// Runtuh! — missions and scoring: three challenges with stars, height + stability.
// One clear job: track progress, award stars and score, render the mission panel.

import { MISSIONS, WORLD } from './config.js';
import { countIntactSticks, towerHeight } from './physics.js';
import { makeBridge, makeTower, makeWreckingBall } from './world.js';
import { addBall } from './physics.js';

export function createMissions(world, state) {
  const progress = {
    tower: { stars: 0, done: false, best: 0 },
    bridge: { stars: 0, done: false, ballsDropped: 0, tested: false },
    smash: { stars: 0, done: false, towerSticks: 0, brokenAtStart: 0 },
  };
  let bridgeArmed = false;
  let bridgeTimer = 0;

  function starsFor(id, value) {
    if (id === 'tower') return value >= 7 ? 3 : value >= 5.5 ? 2 : value >= 4 ? 1 : 0;
    if (id === 'bridge') return value >= 3 ? 3 : value >= 2 ? 2 : value >= 1 ? 1 : 0;
    return value >= 0.8 ? 3 : value >= 0.5 ? 2 : value >= 0.25 ? 1 : 0;
  }

  function totalStars() {
    return progress.tower.stars + progress.bridge.stars + progress.smash.stars;
  }

  function startBridgeTest() {
    if (bridgeArmed) return;
    bridgeArmed = true;
    bridgeTimer = 0;
    progress.bridge.ballsDropped = 0;
    // Drop 3 balls above the bridge deck, one per second.
    state.bridgeDrops = [0, 60, 120];
    state.toast('Jembatan diuji: 3 bola dijatuhkan!');
  }

  function startSmashMission() {
    // Build a fresh tower and hand the player one wrecking ball.
    const before = world.sticks.length;
    makeTower(world, 640, WORLD.groundY, 10, 'wood');
    makeWreckingBall(world, 420, 90);
    progress.smash.towerSticks = world.sticks.length - before;
    progress.smash.brokenAtStart = world.sticks.filter((s) => s.broken).length;
    state.toast('Ayunkan bola penghancur ke menara!');
  }

  function update(dt) {
    // Tower mission: height of the tallest standing structure.
    const h = towerHeight(world);
    progress.tower.best = Math.max(progress.tower.best, h);
    const ts = starsFor('tower', progress.tower.best);
    if (ts > progress.tower.stars) {
      progress.tower.stars = ts;
      if (ts === 3) { progress.tower.done = true; state.score += 100; state.toast('🏆 Misi Menara selesai! +100'); }
    }

    // Bridge mission: after the drops, check the deck survived.
    if (bridgeArmed) {
      bridgeTimer += dt;
      if (state.bridgeDrops) {
        state.bridgeDrops = state.bridgeDrops.filter((t) => {
          if (bridgeTimer >= t) {
            addBall(world, 560 + Math.random() * 160, 300, 16, 'stone');
            progress.bridge.ballsDropped++;
            return false;
          }
          return true;
        });
      }
      if (bridgeTimer > 320) {
        bridgeArmed = false;
        const intact = countIntactSticks(world);
        const broken = world.sticks.length - intact;
        const survived = broken <= 2;
        const bs = survived ? starsFor('bridge', 3) : starsFor('bridge', 1);
        if (bs > progress.bridge.stars) {
          progress.bridge.stars = bs;
          if (survived) { progress.bridge.done = true; state.score += 100; state.toast('🏆 Misi Jembatan selesai! +100'); }
          else state.toast('Jembatan patah — coba material lebih kuat!');
        }
      }
    }

    // Smash mission: fraction of the tower's sticks broken.
    if (progress.smash.towerSticks > 0 && !progress.smash.done) {
      const brokenNow = world.sticks.filter((s) => s.broken).length - progress.smash.brokenAtStart;
      const frac = brokenNow / progress.smash.towerSticks;
      const ss = starsFor('smash', frac);
      if (ss > progress.smash.stars) {
        progress.smash.stars = ss;
        if (frac >= 0.5) { progress.smash.done = true; state.score += 100; state.toast('🏆 Menara runtuh! +100'); }
      }
    }
  }

  function renderPanel(el) {
    el.innerHTML = '';
    for (const m of MISSIONS) {
      const p = progress[m.id];
      const div = document.createElement('div');
      div.className = 'mission' + (p.done ? ' done' : '');
      const stars = '★'.repeat(p.stars) + '☆'.repeat(3 - p.stars);
      div.innerHTML = `<h3>${m.title} <span class="stars">${stars}</span></h3><p>${m.text}</p>`;
      const btn = document.createElement('button');
      if (m.id === 'bridge') { btn.textContent = '🌉 Bangun & Uji Jembatan'; btn.onclick = () => { makeBridge(world, 520, 760, 560, state.material); startBridgeTest(); }; }
      if (m.id === 'smash') { btn.textContent = '🏗️ Mulai Misi Runtuh'; btn.onclick = () => startSmashMission(); }
      if (m.id === 'tower') { btn.textContent = '🏰 Menara contoh'; btn.onclick = () => { makeTower(world, 640, WORLD.groundY, 10, 'wood'); }; }
      div.appendChild(btn);
      el.appendChild(div);
    }
  }

  return { progress, totalStars, update, renderPanel, startBridgeTest, startSmashMission };
}
