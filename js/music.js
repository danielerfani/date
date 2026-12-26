/**
 * موتور موسیقی پس‌زمینه رمانتیک (Felt Piano + Velvet Strings + Hall Reverb)
 * - پخش خودکار به‌صورت پیش‌فرض (و در صورت محدودیت مرورگر موبایل، باز شدن آنی روی اولین لمس)
 * - ۸ میزان ملودی رمانتیک طولانی‌تر، گرم و آرام با صدای نسبتاً کم (۲۲٪)
 */
window.RomanticMusic = (function () {
  let ctx = null;
  let masterGain = null;
  let isPlaying = false;
  let isMuted = false;
  let userPaused = false;
  let barIndex = 0;

  const N = {
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77,
  };

  // چرخه ۸ میزانی رمانتیک (بخش اول لطیف + بخش دوم احساسی و اوج ملایم)
  const PROGRESSION = [
    {
      pad: [N.F3, N.A3, N.C4, N.E4],
      arp: [N.F3, N.C4, N.E4, N.A4, N.C5, N.A4, N.E4, N.C4],
      melody: [
        { step: 0, note: N.A5, dur: 1.9 },
        { step: 3, note: N.G5, dur: 1.3 },
        { step: 5, note: N.E5, dur: 1.7 },
      ],
    },
    {
      pad: [N.G3, N.B3, N.D4, N.E4],
      arp: [N.G3, N.D4, N.G4, N.B4, N.D5, N.B4, N.G4, N.D4],
      melody: [
        { step: 0, note: N.D5, dur: 1.9 },
        { step: 4, note: N.E5, dur: 1.4 },
        { step: 6, note: N.D5, dur: 1.3 },
      ],
    },
    {
      pad: [N.E3, N.G3, N.B3, N.D4],
      arp: [N.E3, N.B3, N.E4, N.G4, N.B4, N.G4, N.E4, N.B3],
      melody: [
        { step: 0, note: N.G5, dur: 2.1 },
        { step: 4, note: N.E5, dur: 1.4 },
        { step: 6, note: N.D5, dur: 1.3 },
      ],
    },
    {
      pad: [N.A3, N.C4, N.E4, N.B4],
      arp: [N.A3, N.E4, N.A4, N.B4, N.C5, N.B4, N.E4, N.C4],
      melody: [
        { step: 0, note: N.C5, dur: 2.3 },
        { step: 4, note: N.B4, dur: 1.2 },
        { step: 6, note: N.A4, dur: 1.7 },
      ],
    },
    // بخش دوم (اوج لطیف)
    {
      pad: [N.D3, N.F3, N.A3, N.C4],
      arp: [N.D3, N.A3, N.D4, N.F4, N.A4, N.F4, N.D4, N.A3],
      melody: [
        { step: 0, note: N.F5, dur: 1.8 },
        { step: 3, note: N.E5, dur: 1.2 },
        { step: 5, note: N.D5, dur: 1.6 },
      ],
    },
    {
      pad: [N.G3, N.B3, N.D4, N.F4],
      arp: [N.G3, N.D4, N.G4, N.B4, N.D5, N.B4, N.G4, N.D4],
      melody: [
        { step: 0, note: N.G5, dur: 1.8 },
        { step: 3, note: N.A5, dur: 1.5 },
        { step: 6, note: N.G5, dur: 1.3 },
      ],
    },
    {
      pad: [N.C3, N.G3, N.B3, N.E4],
      arp: [N.C3, N.G3, N.C4, N.E4, N.G4, N.E4, N.C4, N.G3],
      melody: [
        { step: 0, note: N.E5, dur: 2.2 },
        { step: 4, note: N.G5, dur: 1.6 },
      ],
    },
    {
      pad: [N.A3, N.E4, N.A4, N.C5],
      arp: [N.A3, N.E4, N.A4, N.C5, N.E5, N.C5, N.A4, N.E4],
      melody: [
        { step: 0, note: N.A5, dur: 2.4 },
        { step: 5, note: N.E5, dur: 1.8 },
      ],
    },
  ];

  function createHallReverb(audioCtx, durationSec = 3.0) {
    const rate = audioCtx.sampleRate;
    const length = Math.floor(rate * durationSec);
    const impulse = audioCtx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const decay = Math.pow(1 - i / length, 2.6);
        data[i] = (Math.random() * 2 - 1) * decay * 0.45;
      }
    }
    const conv = audioCtx.createConvolver();
    conv.buffer = impulse;
    return conv;
  }

  function ensureContext() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();

    masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    const warmFilter = ctx.createBiquadFilter();
    warmFilter.type = "lowpass";
    warmFilter.frequency.setValueAtTime(2800, ctx.currentTime);
    warmFilter.Q.setValueAtTime(0.55, ctx.currentTime);

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-14, ctx.currentTime);
    compressor.ratio.setValueAtTime(3, ctx.currentTime);

    const reverb = createHallReverb(ctx, 2.4);
    const wetGain = ctx.createGain();
    wetGain.gain.setValueAtTime(0.42, ctx.currentTime);

    masterGain.connect(warmFilter);
    warmFilter.connect(compressor);
    warmFilter.connect(reverb);
    reverb.connect(wetGain);
    wetGain.connect(compressor);
    compressor.connect(ctx.destination);
    return true;
  }

  function playFeltNote(freq, startTime, duration, velocity = 0.13) {
    if (!ctx || !masterGain) return;
    const noteGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(Math.min(freq * 4.0, 1800), startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.35, 320), startTime + duration);

    noteGain.gain.setValueAtTime(0.0001, startTime);
    noteGain.gain.linearRampToValueAtTime(velocity, startTime + 0.032);
    noteGain.gain.exponentialRampToValueAtTime(velocity * 0.3, startTime + duration * 0.45);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    const osc1 = ctx.createOscillator();
    osc1.type = "triangle";
    osc1.frequency.setValueAtTime(freq, startTime);

    const osc2 = ctx.createOscillator();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(freq * 2, startTime);
    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.16, startTime);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(noteGain);
    noteGain.connect(masterGain);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + duration + 0.05);
    osc2.stop(startTime + duration + 0.05);
  }

  function playWarmPad(freqs, startTime, duration) {
    if (!ctx || !masterGain) return;
    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.0001, startTime);
    padGain.gain.linearRampToValueAtTime(0.14, startTime + 1.0);
    padGain.gain.setValueAtTime(0.14, startTime + duration - 1.1);
    padGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(840, startTime);

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f * (idx % 2 === 0 ? 1.0012 : 0.9988), startTime);
      osc.connect(filter);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.1);
    });

    filter.connect(padGain);
    padGain.connect(masterGain);
  }

  function scheduleBar() {
    if (!isPlaying || !ctx) return;
    const chord = PROGRESSION[barIndex % PROGRESSION.length];
    barIndex += 1;

    const stepSec = 0.46; // تمپوی آرام و رویایی
    const barDur = stepSec * 8;
    const now = ctx.currentTime + 0.05;

    playWarmPad(chord.pad, now, barDur + 0.35);
    chord.arp.forEach((freq, i) => {
      playFeltNote(freq, now + i * stepSec, stepSec * 3.1, 0.26);
    });
    chord.melody.forEach((m) => {
      playFeltNote(m.note, now + m.step * stepSec, m.dur, 0.36);
    });

    setTimeout(scheduleBar, barDur * 1000 - 120);
  }

  function start(onStateChange) {
    if (userPaused) return false;
    if (!ensureContext()) return false;

    const begin = () => {
      if (!isPlaying) {
        isPlaying = true;
        isMuted = false;
        masterGain.gain.cancelScheduledValues(ctx.currentTime);
        masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), ctx.currentTime);
        masterGain.gain.linearRampToValueAtTime(0.68, ctx.currentTime + 1.6);
        scheduleBar();
      } else if (isMuted) {
        setMuted(false);
      }
      if (onStateChange) onStateChange(true);
    };

    if (ctx.state === "running") {
      begin();
      return true;
    }

    ctx
      .resume()
      .then(() => {
        if (ctx.state === "running") begin();
      })
      .catch(() => {});
    return false;
  }

  function setMuted(muted) {
    isMuted = muted;
    if (!ctx || !masterGain) return;
    masterGain.gain.cancelScheduledValues(ctx.currentTime);
    masterGain.gain.setTargetAtTime(muted ? 0.0001 : 0.68, ctx.currentTime, 0.2);
  }

  function toggle() {
    if (!isPlaying || (ctx && ctx.state !== "running")) {
      userPaused = false;
      start();
      return true;
    }
    const nextMuted = !isMuted;
    userPaused = nextMuted;
    setMuted(nextMuted);
    return !nextMuted;
  }

  function playSparkle(high = false) {
    if (isMuted || !ensureContext()) return;
    if (ctx.state !== "running") return;
    const now = ctx.currentTime;
    const notes = high ? [N.C5, N.E5, N.G5, N.C5 * 2] : [N.E5, N.G5];
    notes.forEach((f, idx) => {
      playFeltNote(f, now + idx * 0.075, 0.55, 0.24);
    });
  }

  return {
    start,
    toggle,
    playSparkle,
    isActive() {
      return isPlaying && !isMuted && ctx && ctx.state === "running";
    },
  };
})();
