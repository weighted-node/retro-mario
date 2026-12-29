const SFX = (() => {
  let ctx;
  function tone(freq, dur, type = "square", gainVal = 0.08, delay = 0) {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, ctx.currentTime + delay);
      g.gain.setValueAtTime(gainVal, ctx.currentTime + delay);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + dur);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(ctx.currentTime + delay);
      o.stop(ctx.currentTime + delay + dur);
    } catch (_) {}
  }
  return {
    jump: () => tone(520, 0.12, "square", 0.07),
    coin: () => { tone(988, 0.07); tone(1319, 0.16, "square", 0.07, 0.07); },
    bump: () => tone(150, 0.08, "triangle", 0.12),
    stomp: () => tone(240, 0.09, "square", 0.09),
    powerup: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.08, "square", 0.07, i * 0.06)),
    die: () => [400, 320, 240, 150].forEach((f, i) => tone(f, 0.12, "sawtooth", 0.07, i * 0.1))
  };
})();