/* Desert Rescue • "Above the Caldera"
   Original score and effects. Everything is synthesized on the device.
   Set a scene at any time. Call unlock() inside a user gesture. */
const Sound = (() => {
  let ac, master, sfx, noise, waves, band, timer;
  let muted = false, cue = 'silent', stage = 1, step = 0, next = 0, resume = '';
  const heard = Object.create(null);
  const hz = note => 440 * 2 ** ((note - 69) / 12);
  const hidden = () => typeof document !== 'undefined' && document.hidden;
  const tempo = { title:114, story:82, run:128, boss:156, ending:106 };
  const pace = [0, 0, 5, 10, -4, 14], transpose = [0, 0, 2, -2, 3, -1];

  function bus(level) {
    const node = ac.createGain();
    node.gain.value = level;
    node.connect(master);
    return node;
  }

  function init() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return false;
    ac = new Context({ latencyHint:'interactive' });
    const limiter = ac.createDynamicsCompressor();
    limiter.threshold.value = -11;
    limiter.knee.value = 8;
    limiter.ratio.value = 5;
    limiter.attack.value = .003;
    limiter.release.value = .17;
    master = ac.createGain();
    master.gain.value = muted || hidden() ? 0 : .82;
    master.connect(limiter);
    limiter.connect(ac.destination);
    sfx = bus(.92);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const sample = noise.getChannelData(0);
    for (let i = 0; i < sample.length; i++) sample[i] = Math.random() * 2 - 1;
    // Short bright partials sit on top of a softer reed/pulse fundamental.
    const wave = parts => ac.createPeriodicWave(parts.map(() => 0), parts);
    waves = {
      reed: wave([0, 1, .3, .52, -.18, .12, 0, -.1]),
      bass: wave([0, 1, .48, .2, .12, .08]),
      wire: wave([0, 1, .5, 0, .25, -.28, .14, 0, .08, 0, 0, -.15]),
      horn: wave([0, 1, .72, .44, .4, .27, .2, .09, -.08])
    };
    ac.onstatechange = sync;
    document.addEventListener('visibilitychange', sync);
    return true;
  }

  function unlock() {
    if (muted) return;
    try {
      if (!ac && !init()) return;
      if (ac.state !== 'running') ac.resume().then(sync).catch(() => {});
      else sync();
    } catch (_) { /* The game remains playable without audio output. */ }
  }

  function mute(value) {
    muted = !!value;
    if (muted) sync();
    else unlock();
  }

  // A disposable music bus lets even long tails fade out promptly on scene cuts.
  function stop() {
    if (!band) return;
    clearInterval(timer);
    band.gain.setTargetAtTime(0, ac.currentTime, .009);
    const old = band;
    setTimeout(() => old.disconnect(), 150);
    band = null;
  }

  function sync() {
    if (!ac) return;
    const play = !hidden() && !muted && ac.state === 'running';
    master.gain.setTargetAtTime(play ? .82 : 0, ac.currentTime, .008);
    if (!play || !tempo[cue]) return stop();
    if (band) return;
    band = bus(cue === 'story' ? .49 : .71);
    next = ac.currentTime + .024;
    schedule();
    timer = setInterval(schedule, 35);
  }

  function scene(name, round = 1) {
    round = Math.max(1, Math.min(5, round | 0));
    if (cue === name && stage === round) return;
    stop();
    if (name === 'pause') resume = cue + stage;
    else if (cue !== 'pause' || resume !== name + round) step = 0;
    stage = round;
    cue = name;
    sync();
    if (name === 'clear' || name === 'over') fx(name);
  }

  function schedule() {
    const tick = 15 / (tempo[cue] + (cue === 'run' ? pace[stage] : 0));
    // Skip stale notes when a background tab or busy renderer stalls the clock.
    const now = ac.currentTime;
    if (next < now) {
      const missed = Math.ceil((now - next) / tick);
      step += missed;
      next += missed * tick;
    }
    while (next < now + .14) {
      score(step++, next, tick);
      next += tick;
    }
  }

  function voice(dst, t, duration, volume, pan, attack, decay) {
    const env = ac.createGain(), gain = env.gain;
    gain.setValueAtTime(0, t);
    gain.linearRampToValueAtTime(volume, t + attack);
    if (!decay) gain.linearRampToValueAtTime(volume * .65, t + duration * .63);
    gain.exponentialRampToValueAtTime(.0001, t + duration);
    if (pan && ac.createStereoPanner) {
      const position = ac.createStereoPanner();
      position.pan.value = pan;
      env.connect(position);
      position.connect(dst);
    } else env.connect(dst);
    return env;
  }

  function tone(dst, t, type, f, dur, vol, pan = 0, end = f, attack = .005, pluck = false) {
    const osc = ac.createOscillator();
    if (waves[type]) osc.setPeriodicWave(waves[type]);
    else osc.type = type;
    osc.frequency.setValueAtTime(f, t);
    if (f !== end) osc.frequency.exponentialRampToValueAtTime(end, t + dur * .85);
    osc.connect(voice(dst, t, dur, vol, pan, attack, pluck));
    osc.start(t);
    osc.stop(t + dur + .012);
  }

  function hiss(dst, t, f, end, dur, vol, pan = 0, q = 1) {
    const source = ac.createBufferSource(), filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(f, t);
    filter.frequency.exponentialRampToValueAtTime(end, t + dur);
    filter.Q.value = q;
    source.buffer = noise;
    source.connect(filter);
    filter.connect(voice(dst, t, dur, vol, pan, .005, true));
    source.start(t, Math.random() * .2);
    source.stop(t + dur);
  }

  // Hijaz melody, one character per sixteenth. Dash holds, dot rests.
  const pitch = { x:-5, v:-2, d:0, e:1, f:4, g:5, a:7, b:8, c:10, D:12, E:13, F:16, G:17 };
  const theme = [
    ['d','d--.a--gf-e-d-f-'], ['e','g--.b--a.g--e---'],
    ['c','v-e-g--.c-b-a-g-'], ['d','f---ed----..x-v-'],
    ['g','d--.g--ab-a-g-d-'], ['e','e--.g--.b-c-D---'],
    ['a','c--b.a--.g-f-ed-'], ['d','d-------..x-d-e-'],
    ['d','f-a-D---.a--D-a-'], ['c','c--g.c-D-E-Dc---'],
    ['g','b--.a-g-d--.g-ab'], ['d','a-------..agf-e-'],
    ['e','g-.gb--.c--.E-D-'], ['c','c--.g--.e-g-b-c-'],
    ['a','a-b-a--gf--.g-e-'], ['d','d-------........']
  ];
  const siege = [
    ['d','d-x-d-e-.f--e---'], ['e','e-v-e-g-.b-ag---'],
    ['c','c-g-c-g-.c-Db-a-'], ['a','a--g.f--.e--.x--'],
    ['g','g-d-g-a-.b--a---'], ['e','b-g-b-c-.E--D-c-'],
    ['a','a-a-b-a-.g--f-e-'], ['d','d--.d---.f-ga---']
  ];
  // Bass root offset, then close-position chord degrees.
  const chords = {d:[0,0,4,7,12], e:[1,1,5,8,13], c:[-2,-2,1,5,10], g:[5,0,5,8,12], a:[-5,-5,1,4,7]};
  function score(n, t, dt) {
    const i = n % 16, bar = Math.floor(n / 16), boss = cue === 'boss', story = cue === 'story';
    const action = boss || cue === 'run', notes = boss ? siege : theme;
    const part = bar % notes.length;
    const [chord, melody] = notes[part], ch = chords[chord];
    const root = 62 + (action ? transpose[stage] : 0), key = root - 24;
    const play = (type, note, len, vol, pan, at = t, attack = .005, decay = false) =>
      tone(band, at, type, hz(note), len * dt, vol, pan, hz(note), attack, decay);
    // Opening drone, then strings and plucked counterpoint.
    if (!i) {
      const pad = story || cue === 'ending';
      play('triangle', key + ch[0], pad ? 18 : 8, pad ? .104 : .06, 0, t, .085);
      for (const k of [1,2,3]) play('reed', key + 12 + ch[k], pad ? 20 : 13,
        pad ? .035 : .021, (k - 2) * .6, t + k * .012, .13);
    }
    if ((story && [0,6,10,15].includes(i)) || (!story && !(i % 2))) {
      const k = [1,3,2,4,3,2,4,3][i >> 1];
      const note = root + ch[k] - (story ? 0 : 12);
      play('wire', note, 4, story ? .083 : .066, -.5, t, .003, true);
      play('triangle', note, 5, .037, .6, t + dt * 3, .005, true);
    }
    if (story) return;
    const groove = boss ? 'x.xx..x.x.x..x.x' : 'x..x..x.x..x..x.';
    if (groove[i] === 'x') {
      const note = key + ch[0] + (i === 6 || i === 14 ? 12 : i === 11 ? 7 : 0);
      play('bass', note, i % 8 ? 1.4 : 2.6, i % 8 ? .1 : .155, 0);
    }
    // The second pass lets the rhythm section take the hook for four bars.
    const breakBar = action && !boss && bar % 32 >= 16 && bar % 32 < 20;
    if (breakBar && i % 4 === 2) {
      for (const k of [1,2,3]) play('horn', root + ch[k] - 12, 1.5, .045, .27);
    } else if (!breakBar && pitch[melody[i]] !== undefined) {
      let len = 1;
      while (melody[i + len] === '-') len++;
      const note = root + pitch[melody[i]];
      play(boss || cue === 'title' ? 'horn' : 'reed', note, len + .23, .094, .1);
      play('wire', note + 12, 1.8, .034, -.24, t, .003, true);
      play('triangle', note, len + 1.8, .035, .48, t + dt * 3, .008, true);
      if (cue === 'ending' || (len >= 3 && part >= 8)) play('reed', note - 12, len, .049, -.3);
    }
    const fill = bar % 4 === 3 && i >= 12;
    if ([0,6,8].includes(i) || (boss && [3,10,14].includes(i))) {
      tone(band, t, 'sine', 167, .183, .28, 0, 40, .002, true);
      hiss(band, t, 3800, 350, .071, .12);
    }
    if (i === 4 || i === 12 || (fill && (boss || i === 15 || bar % 8 === 7))) {
      tone(band, t, 'triangle', 218, .16, .155, -.17, 118, .002, true);
      hiss(band, t, 3400, 1100, .235, .3, -.15, .7);
    }
    if (!(i % 2) || (boss && i % 4 === 3))
      hiss(band, t, 8100, 6200, i % 4 === 2 ? .116 : .056, i % 4 === 2 ? .09 : .055, .42);
    if (i === 3 || i === 10 || i === 11)
      tone(band, t, 'sine', i === 10 ? 415 : 328, .105, .11, .34, 196, .002, true);
    if (!(n % 128)) hiss(band, t, 7000, 3400, .72, .2, -.32);
  }

  function fx(name) {
    if (!ac || muted || hidden() || ac.state === 'closed') return;
    const now = ac.currentTime, t = now + .004;
    const gap = name === 'clear' || name === 'over' ? 1 : name === 'text' ? .057 : .028;
    if (now - heard[name] < gap) return;
    heard[name] = now;
    const zap = (type, f, end, dur, v, delay = 0, pan = 0, decay = true) =>
      tone(sfx, t + delay, type, f, dur, v, pan, end, .003, decay);
    const air = (f, end, dur, v, delay = 0, pan = 0, q) => hiss(sfx, t + delay, f, end, dur, v, pan, q);
    const bells = (seq, dt, type = 'wire', v = .12, len = .32) =>
      seq.forEach((note,i) => zap(type, hz(note), hz(note), len, v, dt * i, i % 2 ? .24 : -.24));
    switch (name) {
      case 'menu': zap('reed', 545, 834, .085, .1); break;
      case 'confirm': bells([69,74,78], .046); break;
      case 'text': zap('triangle', 446 + Math.random()*70, 325, .045, .05); break;
      case 'gate':
        air(270, 5400, .77, .4);
        zap('bass', 58, 166, .72, .19);
        bells([50,57,62,66,69,74,78,81], .085, 'wire', .1, .66);
        break;
      case 'count': zap('reed', 587, 587, .143, .145, 0, 0, false); break;
      case 'go': bells([74,78,81,86], .035, 'horn', .105, .49); break;
      case 'jump':
        zap('triangle', 224, 815, .178, .15, 0, 0, false);
        air(870, 3200, .136, .137); break;
      case 'land': air(850, 320, .111, .195); zap('sine', 170, 68, .1, .18); break;
      case 'bounce': zap('reed', 175, 935, .165, .129, 0, 0, false); bells([81], 0); break;
      case 'throw':
        // Whip crack, then three staggered metallic passes of the disc.
        air(5400, 410, .175, .37, 0, -.17, .8);
        zap('wire', 1095, 184, .155, .127);
        for (let i = 0; i < 3; i++) {
          air(2670, 800, .069, .21, .067 + i * .045, .26, 1.7);
          zap('sine', 1468, 1400, .12, .043, .064 + i * .045, .24);
        }
        break;
      case 'return':
        air(1130, 7600, .095, .28, 0, .19);
        zap('triangle', 358, 1213, .102, .09, 0, -.2);
        zap('wire', 1730, 1380, .088, .07, .061);
        break;
      case 'hit': air(4100, 460, .168, .47); zap('horn', 277, 54, .156, .22); break;
      case 'kill': air(1700, 300, .32, .44); zap('bass', 165, 41, .238, .27); bells([76,83], .038, 'triangle', .085); break;
      case 'pickup': bells([74,78,81,86], .068, 'wire', .144, .41); break;
      case 'stone':
        for (let i = 0; i < 4; i++) air(1650 - 260*i, 212, .18, .41, i * .041, i % 2 ? .28 : -.28);
        zap('bass', 171, 46, .307, .22); break;
      case 'death': bells([74,69,66,63,62,57,50], .066, 'horn', .165); zap('bass', 247, 43, .64, .23); break;
      case 'respawn': bells([62,66,69,74,81], .052); air(850, 4100, .32, .17); break;
      case 'warning':
        zap('horn', 330, 311, .19, .128, 0, 0, false);
        zap('horn', 330, 311, .19, .128, .25, 0, false); break;
      case 'fire': air(1440, 290, .27, .33); zap('triangle', 511, 132, .23, .155); break;
      case 'boom': air(3100, 144, .68, .53, 0, 0, .54); zap('bass', 180, 32, .73, .34); break;
      case 'clear':
        bells([62,66,69,74,73,74,78,81], .106, 'horn', .15, .356);
        for (const note of [50,57,66,74]) zap('reed', hz(note), hz(note), 1.18, .09, .852, 0, false);
        air(7250, 1900, .64, .21, .852); break;
      case 'over':
        bells([62,61,60,58,57,51,50], .204, 'reed', .156, .55);
        zap('bass', 73.42, 73.42, 1.4, .183, 1.224); break;
    }
  }
  return {unlock, mute, scene, fx};
})();
