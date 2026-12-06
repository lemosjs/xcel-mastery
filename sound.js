// Short, locally synthesized bell cues. Pitches in Hz, delay and decay in seconds.
const cues = {
  on:       [[659,0,.33]],
  correct:  [[523,0,.32],[784,.11,.43]],
  miss:     [[392,0,.24],[330,.14,.31]],
  mastery:  [[523,0,.31],[659,.09,.32],[784,.18,.36],[1047,.31,.56]],
  complete: [[440,0,.31],[554,.12,.33],[659,.23,.48]],
  perfect:  [[392,0,.31],[523,.10,.31],[659,.20,.32],[784,.32,.36],[1047,.51,.59]]
};

export function practiceSounds(button, w = window) {
  const key = 'xcel.sound';
  let enabled = true, ctx, bus, ticket = 0;
  try { enabled = w.localStorage.getItem(key) !== 'off'; } catch {}
  function paint() {
    button.setAttribute('aria-pressed', String(enabled));
    button.title = enabled ? 'Mute practice sounds' : 'Enable practice sounds';
    button.querySelector('span').textContent = enabled ? 'Sound on' : 'Sound off';
  }
  function stop() {
    ++ticket;
    if (!bus) return;
    const old = bus;
    bus = null;
    old.gain.setTargetAtTime(0, ctx.currentTime, .006);
    w.setTimeout(() => old.disconnect(), 45);
  }
  // Resume synchronously in the gesture, before the database response.
  function prepare() {
    if (!enabled) return;
    try {
      ctx ??= new w.AudioContext();
      if (ctx.state !== 'running') ctx.resume().catch(()=>{});
    } catch {} // Audio is optional. A blocked device must never block grading.
  }
  async function play(name) {
    if (!enabled || !ctx || !cues[name]) return;
    try {
      stop();
      const current = ticket;
      if (ctx.state !== 'running') await ctx.resume();
      if (!enabled || current !== ticket) return;
      bus = ctx.createGain();
      bus.connect(ctx.destination);
      const start = ctx.currentTime + .012;
      for (const [pitch, delay, duration] of cues[name]) {
        const time = start + delay;
        // Quiet upper partial fades first to give a soft bell attack.
        for (const [multiple, level, decay] of [[1,name==='miss'?.036:.059,duration],[2.01,.008,duration*.49]]) {
          const osc = ctx.createOscillator(), amp = ctx.createGain();
          osc.frequency.value = pitch * multiple;
          amp.gain.setValueAtTime(0,time);
          amp.gain.linearRampToValueAtTime(level,time+.014);
          amp.gain.exponentialRampToValueAtTime(.0001,time+decay);
          osc.connect(amp); amp.connect(bus);
          osc.onended=()=>{osc.disconnect();amp.disconnect();};
          osc.start(time); osc.stop(time+decay+.01);
        }
      }
    } catch {} 
  }
  button.onclick=()=>{
    enabled = !enabled;
    try { w.localStorage.setItem(key,enabled?'on':'off'); } catch {}
    paint();
    if (enabled) {prepare();play('on');} else stop();
  };
  w.addEventListener('storage',e=>{
    if (e.key !== key) return;
    enabled = e.newValue !== 'off';
    paint();
    if (!enabled) stop();
  });
  w.addEventListener('pagehide',stop);
  paint();
  return {prepare, play};
}
