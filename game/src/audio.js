// Runtuh! — WebAudio synth sounds: thuds, cracks and pops, no audio files.
// One clear job: turn physics events into short synthesized sounds.

export function createAudio() {
  let ctx = null;
  let enabled = true;

  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const ac = ensure();
    if (!ac || !enabled) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  function noiseBurst(dur, vol, lowFreq) {
    const ac = ensure();
    if (!ac || !enabled) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowFreq;
    const gain = ac.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start();
  }

  return {
    setEnabled(v) { enabled = v; },
    unlock() { ensure(); },
    playEvent(ev) {
      if (!enabled) return;
      if (ev.type === 'thud') tone(70 + ev.power * 40, 0.12, 'sine', 0.25 * ev.power, 45);
      else if (ev.type === 'break') { noiseBurst(0.14, 0.5, 900); tone(180, 0.08, 'square', 0.12, 90); }
      else if (ev.type === 'pop') { noiseBurst(0.3, 0.6, 500); tone(120, 0.25, 'sine', 0.4, 40); }
    },
  };
}
