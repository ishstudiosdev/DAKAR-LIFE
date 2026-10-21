import type {ActionSound} from './action-presentation';
// Procedural game audio built on the Web Audio API — no sound files.
// Browsers only allow audio after a user gesture, so the context is created
// lazily and every call before then is a silent no-op.

export type Ambience =
  | "shore"
  | "coastal-city"
  | "centre-ville"
  | "sandaga"
  | "plateau"
  | "almadies"
  | "yoff"
  | "grand-theatre";

const MUTE_KEY = "dakarlife-sound-muted";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let white: AudioBuffer | null = null;
let brown: AudioBuffer | null = null;
let muted = readMuted();
let wanted: Ambience | null = null;
let stopAmbient: (() => void) | null = null;
let playing: Ambience | null = null;
const listeners = new Set<(muted: boolean) => void>();

function readMuted() {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

function noiseBuffer(c: AudioContext, kind: "white" | "brown") {
  const buffer = c.createBuffer(1, c.sampleRate * 3, c.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === "white") data[i] = w;
    else {
      last = (last + 0.02 * w) / 1.02;
      data[i] = last * 3.5;
    }
  }
  return buffer;
}

/** Creates/resumes the audio context; call from a user gesture. */
export function unlockAudio() {
  if (typeof window === "undefined") return;
  if (!ctx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(ctx.destination);
    white = noiseBuffer(ctx, "white");
    brown = noiseBuffer(ctx, "brown");
  }
  if (ctx.state === "suspended")
    void ctx.resume().then(() => setAmbience(wanted));
  else if (wanted !== playing) setAmbience(wanted);
}

function ready() {
  return ctx && master && ctx.state === "running" ? ctx : null;
}

export function isMuted() {
  return muted;
}
export function setMuted(value: boolean) {
  muted = value;
  try {
    localStorage.setItem(MUTE_KEY, value ? "1" : "0");
  } catch {}
  if (ctx && master)
    master.gain.setTargetAtTime(value ? 0 : 1, ctx.currentTime, 0.05);
  listeners.forEach((l) => l(value));
}
export function onMuteChange(listener: (muted: boolean) => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function noise(c: AudioContext, buffer: AudioBuffer, loop = true) {
  const src = c.createBufferSource();
  src.buffer = buffer;
  src.loop = loop;
  src.loopStart = Math.random() * 2;
  return src;
}
function filter(c: AudioContext, type: BiquadFilterType, freq: number, q = 1) {
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  return f;
}

/** One soft step: a short filtered noise burst. */
export function footstep() {
  const c = ready();
  if (!c || !white) return;
  const t = c.currentTime;
  const src = noise(c, white, false);
  const lp = filter(c, "lowpass", 500 + Math.random() * 500, 0.7);
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.09, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
  src.connect(lp).connect(gain).connect(master!);
  src.start(t, Math.random() * 2, 0.08);
}

/** Classic two-note coin pickup. */
export function coin() {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  [988, 1319].forEach((freq, i) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "square";
    osc.frequency.value = freq;
    const start = t + i * 0.08;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.07, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + (i ? 0.35 : 0.1));
    osc.connect(gain).connect(master!);
    osc.start(start);
    osc.stop(start + 0.4);
  });
}

/** A bright till bell and drawer click, only after a successful payment. */
export function cashRegister() {
  const c=ready();if(!c||muted||document.hidden)return;
  for(const [i,freq] of [1397,2093,2794].entries()) {
    const start=c.currentTime+i*.065,osc=c.createOscillator(),gain=c.createGain();
    osc.type='sine';osc.frequency.value=freq;
    gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(.055,start+.006);gain.gain.exponentialRampToValueAtTime(.0001,start+.32);
    osc.connect(gain).connect(master!);osc.start(start);osc.stop(start+.35);
  }
  actionPulse('till');
}

function actionPulse(kind:ActionSound) {
  const c=ready();if(!c||!white||muted||document.hidden)return;
  const t=c.currentTime;
  if(kind==='music'){drums(c,master!);return;}
  const profiles:Record<ActionSound,[number,number,number]>={
    eat:[1100,.045,.07],drink:[1400,.035,.11],water:[4200,.06,.28],sleep:[300,.008,.5],relax:[600,.008,.2],phone:[1550,.02,.05],
    kitchen:[1700,.045,.11],keyboard:[2800,.023,.025],tools:[800,.04,.07],music:[180,.035,.13],steps:[500,.045,.07],
    surf:[1700,.045,.5],fishing:[900,.035,.13],brush:[2500,.025,.12],camera:[3600,.055,.055],garden:[600,.035,.12],pages:[3600,.025,.12],till:[2600,.04,.055],scissors:[4000,.025,.045],
  };
  const [frequency,level,duration]=profiles[kind],src=noise(c,white,false),f=filter(c,kind==='water'||kind==='surf'?'highpass':'bandpass',frequency,.7),gain=c.createGain();
  gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(level,t+.009);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  src.connect(f).connect(gain).connect(master!);src.start(t,Math.random(),duration+.02);
}

/** One bounded action loop; callers own its lifetime. Hidden/muted tabs stop it. */
export function startActionSound(kind:ActionSound):()=>void {
  let timer:ReturnType<typeof setInterval>|null=null,stopped=false;
  const period=kind==='music'?1300:kind==='sleep'?2200:kind==='surf'?1000:kind==='keyboard'?230:kind==='camera'?1800:620;
  const sync=()=>{
    if(timer!==null){clearInterval(timer);timer=null;}
    if(stopped||muted||document.hidden)return;
    actionPulse(kind);timer=setInterval(()=>actionPulse(kind),period);
  };
  const unsubscribe=onMuteChange(sync);
  document.addEventListener('visibilitychange',sync);sync();
  return()=>{stopped=true;if(timer!==null)clearInterval(timer);timer=null;unsubscribe();document.removeEventListener('visibilitychange',sync);};
}

type Bed = { out: GainNode; stop: () => void };

// A looping noise layer, optionally swelling like surf.
function noiseBed(
  c: AudioContext,
  out: AudioNode,
  buffer: AudioBuffer,
  type: BiquadFilterType,
  freq: number,
  level: number,
  swell?: { rate: number; depth: number },
): Bed {
  const src = noise(c, buffer);
  const f = filter(c, type, freq, 0.8);
  const gain = c.createGain();
  gain.gain.value = level;
  src.connect(f).connect(gain).connect(out);
  let lfo: OscillatorNode | null = null;
  if (swell) {
    lfo = c.createOscillator();
    lfo.frequency.value = swell.rate;
    const depth = c.createGain();
    depth.gain.value = swell.depth;
    lfo.connect(depth).connect(gain.gain);
    lfo.start();
  }
  src.start();
  return {
    out: gain,
    stop: () => {
      src.stop();
      lfo?.stop();
    },
  };
}

// Calls `fire` at random intervals until stopped.
function every(min: number, max: number, fire: () => void) {
  let id: ReturnType<typeof setTimeout>;
  const loop = () => {
    id = setTimeout(() => {
      fire();
      loop();
    }, (min + Math.random() * (max - min)) * 1000);
  };
  loop();
  return () => clearTimeout(id);
}

function chirp(c: AudioContext, out: AudioNode, level: number) {
  const base = 2600 + Math.random() * 2200;
  const notes = 2 + Math.floor(Math.random() * 3);
  for (let i = 0; i < notes; i++) {
    const t = c.currentTime + i * (0.09 + Math.random() * 0.05);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(base * (0.9 + Math.random() * 0.2), t);
    osc.frequency.exponentialRampToValueAtTime(base * (1.25 + Math.random() * 0.3), t + 0.06);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(level, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    osc.connect(gain).connect(out);
    osc.start(t);
    osc.stop(t + 0.1);
  }
}

// A distant vendor call: a buzzy voice-like tone through a vowel formant.
function call(c: AudioContext, out: AudioNode) {
  const t = c.currentTime;
  const osc = c.createOscillator();
  const formant = filter(c, "bandpass", 700 + Math.random() * 500, 4);
  const gain = c.createGain();
  osc.type = "sawtooth";
  const pitch = 170 + Math.random() * 120;
  osc.frequency.setValueAtTime(pitch, t);
  osc.frequency.linearRampToValueAtTime(pitch * (1.1 + Math.random() * 0.25), t + 0.15);
  osc.frequency.linearRampToValueAtTime(pitch * 0.85, t + 0.5);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.025, t + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
  osc.connect(formant).connect(gain).connect(out);
  osc.start(t);
  osc.stop(t + 0.6);
}

function horn(c: AudioContext, out: AudioNode) {
  const t = c.currentTime;
  const len = 0.18 + Math.random() * 0.25;
  for (const freq of [392, 494]) {
    const osc = c.createOscillator();
    const lp = filter(c, "lowpass", 1400);
    const gain = c.createGain();
    osc.type = "square";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.012, t + 0.02);
    gain.gain.setValueAtTime(0.012, t + len);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.05);
    osc.connect(lp).connect(gain).connect(out);
    osc.start(t);
    osc.stop(t + len + 0.1);
  }
}

// A sabar drum phrase drifting over from the theatre.
function drums(c: AudioContext, out: AudioNode) {
  const pattern = [0, 0.22, 0.33, 0.55, 0.77, 0.88];
  pattern.forEach((at, i) => {
    const t = c.currentTime + at;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "sine";
    const pitch = i % 3 === 0 ? 110 : 190;
    osc.frequency.setValueAtTime(pitch * 1.6, t);
    osc.frequency.exponentialRampToValueAtTime(pitch, t + 0.05);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.05, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    osc.connect(gain).connect(out);
    osc.start(t);
    osc.stop(t + 0.25);
  });
}

function startAmbience(kind: Ambience) {
  const c = ctx!;
  const bus = c.createGain();
  bus.gain.setValueAtTime(0, c.currentTime);
  bus.gain.linearRampToValueAtTime(1, c.currentTime + 1.5);
  bus.connect(master!);
  const beds: Bed[] = [];
  const timers: (() => void)[] = [];
  const birds = (min: number, max: number, level: number) =>
    timers.push(every(min, max, () => chirp(c, bus, level)));
  if (kind === "shore" || kind === "almadies") {
    beds.push(noiseBed(c, bus, brown!, "lowpass", 600, 0.16, { rate: 0.11, depth: 0.12 }));
    beds.push(noiseBed(c, bus, white!, "highpass", 2500, 0.012, { rate: 0.11, depth: 0.01 }));
  } else if (kind === "coastal-city") {
    birds(2.5, 6, 0.018);
    beds.push(noiseBed(c, bus, brown!, "lowpass", 300, 0.025));
  } else if (kind === "yoff") {
    birds(0.6, 2.6, 0.03);
    beds.push(noiseBed(c, bus, brown!, "lowpass", 450, 0.07, { rate: 0.09, depth: 0.05 }));
  } else if (kind === "sandaga") {
    beds.push(noiseBed(c, bus, white!, "bandpass", 650, 0.045));
    beds.push(noiseBed(c, bus, white!, "bandpass", 1500, 0.02));
    // Crowd murmur rises and falls irregularly.
    timers.push(
      every(0.15, 0.4, () =>
        beds[0].out.gain.setTargetAtTime(0.03 + Math.random() * 0.04, c.currentTime, 0.1),
      ),
    );
    timers.push(every(1.2, 3.5, () => call(c, bus)));
  } else if (kind === "plateau") {
    beds.push(noiseBed(c, bus, brown!, "lowpass", 260, 0.1, { rate: 0.05, depth: 0.03 }));
    timers.push(every(6, 15, () => horn(c, bus)));
  } else if (kind === "grand-theatre") {
    beds.push(noiseBed(c, bus, brown!, "lowpass", 300, 0.04));
    timers.push(every(3, 7, () => drums(c, bus)));
    birds(4, 9, 0.015);
  } else {
    // Centre Ville Park: fountain trickle and birds.
    beds.push(noiseBed(c, bus, white!, "highpass", 3200, 0.018, { rate: 0.7, depth: 0.006 }));
    birds(1.5, 5, 0.022);
  }
  return () => {
    timers.forEach((stop) => stop());
    bus.gain.setTargetAtTime(0, c.currentTime, 0.3);
    setTimeout(() => {
      beds.forEach((b) => b.stop());
      bus.disconnect();
    }, 1500);
  };
}

/** Switches the looping neighborhood ambience; null for silence (indoors). */
export function setAmbience(kind: Ambience | null) {
  wanted = kind;
  if (!ready() || kind === playing) return;
  stopAmbient?.();
  stopAmbient = kind ? startAmbience(kind) : null;
  playing = kind;
}

/** A friendly double toot when a ride pulls up. */
export function honk() {
  const c = ready();
  if (!c) return;
  horn(c, master!);
  setTimeout(() => ready() && horn(c, master!), 260);
}

/** Engine drone for the length of a ride; returns a stop function. */
export function engine(kind: "taxi" | "car-rapide" | "car"): () => void {
  const c = ready();
  if (!c) return () => {};
  const osc = c.createOscillator(),
    wobble = c.createOscillator(),
    depth = c.createGain(),
    lp = filter(c, "lowpass", 420),
    gain = c.createGain();
  osc.type = "sawtooth";
  osc.frequency.value = kind === "car-rapide" ? 48 : 62;
  wobble.frequency.value = 7;
  depth.gain.value = 4;
  wobble.connect(depth).connect(osc.frequency);
  gain.gain.setValueAtTime(0, c.currentTime);
  gain.gain.linearRampToValueAtTime(0.045, c.currentTime + 0.4);
  osc.connect(lp).connect(gain).connect(master!);
  osc.start();
  wobble.start();
  return () => {
    gain.gain.setTargetAtTime(0, c.currentTime, 0.2);
    setTimeout(() => {
      osc.stop();
      wobble.stop();
    }, 1000);
  };
}
