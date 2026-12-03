import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../client/public/sounds');
fs.mkdirSync(OUT_DIR, { recursive: true });

const SAMPLE_RATE = 22050; // Crisp & fast-loading for web games

function writeWav(filename, samples) {
  const numSamples = samples.length;
  const buffer = Buffer.alloc(44 + numSamples * 2);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + numSamples * 2, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM
  buffer.writeUInt16LE(1, 20); // format
  buffer.writeUInt16LE(1, 22); // mono
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples * 2, 40);

  // Soft-clip limiter & write 16-bit PCM
  for (let i = 0; i < numSamples; i++) {
    const s = Math.tanh(samples[i] * 0.95);
    const v = Math.max(-32767, Math.min(32767, Math.round(s * 32767)));
    buffer.writeInt16LE(v, 44 + i * 2);
  }
  fs.writeFileSync(path.join(OUT_DIR, filename), buffer);
  console.log(`Generated ${filename} (${(buffer.length / 1024).toFixed(1)} KB)`);
}

function createBuffer(durationSec) {
  return new Float32Array(Math.floor(SAMPLE_RATE * durationSec));
}

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Simple deterministic PRNG for consistent noise/rattles
let seed = 1337;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
}

function addTone(buf, startSec, durSec, freqStart, freqEnd, vol, wave = 'sine', attack = 0.008, decay = 0.08) {
  const startIdx = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const idx = startIdx + i;
    if (idx < 0 || idx >= buf.length) continue;
    const t = i / SAMPLE_RATE;
    const progress = i / len;
    const freq = freqStart + (freqEnd - freqStart) * progress;
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;

    let env = 1;
    if (t < attack) env = t / attack;
    else if (t > durSec - decay) env = Math.max(0, (durSec - t) / decay);
    env *= Math.exp(-progress * 1.4);

    let sample = 0;
    if (wave === 'sine') sample = Math.sin(phase);
    else if (wave === 'triangle') sample = (2 / Math.PI) * Math.asin(Math.sin(phase));
    else if (wave === 'square') sample = Math.sin(phase) >= 0 ? 0.65 : -0.65;
    else if (wave === 'saw') sample = 2 * ((phase / (2 * Math.PI)) % 1) - 1;
    else if (wave === 'marimba') {
      sample = Math.sin(phase) * 0.8 + Math.sin(phase * 4) * 0.2 * Math.exp(-progress * 8);
    } else if (wave === 'bell') {
      sample =
        Math.sin(phase) * 0.65 +
        Math.sin(phase * 2) * 0.25 * Math.exp(-progress * 3) +
        Math.sin(phase * 3) * 0.15 * Math.exp(-progress * 5);
    }

    buf[idx] += sample * env * vol;
  }
}

function addNoiseBurst(buf, startSec, durSec, vol, lpAlpha = 0.35) {
  const startIdx = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  let prev = 0;
  for (let i = 0; i < len; i++) {
    const idx = startIdx + i;
    if (idx < 0 || idx >= buf.length) continue;
    const progress = i / len;
    const n = rand() * 2 - 1;
    prev = prev + lpAlpha * (n - prev);
    const env = Math.sin(Math.PI * Math.min(1, progress * 6)) * Math.exp(-progress * 6);
    buf[idx] += prev * env * vol;
  }
}

function addKick(buf, startSec, vol = 0.55) {
  addTone(buf, startSec, 0.14, 150, 42, vol, 'sine', 0.002, 0.06);
}

function addSnare(buf, startSec, vol = 0.35) {
  addNoiseBurst(buf, startSec, 0.12, vol, 0.55);
  addTone(buf, startSec, 0.08, 220, 110, vol * 0.6, 'triangle', 0.002, 0.04);
}

function addHiHat(buf, startSec, vol = 0.14) {
  const startIdx = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(0.045 * SAMPLE_RATE);
  let prev = 0;
  for (let i = 0; i < len; i++) {
    const idx = startIdx + i;
    if (idx < 0 || idx >= buf.length) continue;
    const n = rand() * 2 - 1;
    const hp = n - prev;
    prev = n * 0.85;
    const env = Math.exp(-(i / len) * 6);
    buf[idx] += hp * env * vol;
  }
}

// 1. dice-roll.wav
{
  const buf = createBuffer(1.1);
  const hits = [0.02, 0.09, 0.15, 0.22, 0.30, 0.38, 0.47, 0.57, 0.69, 0.83];
  hits.forEach((t, i) => {
    const f = 320 + (i % 3) * 90 + rand() * 70;
    addTone(buf, t, 0.045, f, f * 0.7, 0.42, 'marimba', 0.002, 0.02);
    addNoiseBurst(buf, t, 0.03, 0.28, 0.5);
  });
  addTone(buf, 0.92, 0.16, 523, 784, 0.45, 'bell', 0.004, 0.08);
  writeWav('dice-roll.wav', buf);
}

// 2. step.wav
{
  const buf = createBuffer(0.18);
  addTone(buf, 0.0, 0.14, 420, 680, 0.5, 'marimba', 0.004, 0.06);
  writeWav('step.wav', buf);
}

// 3. lap-bonus.wav
{
  const buf = createBuffer(1.3);
  const notes = [60, 64, 67, 72, 76, 79, 84];
  notes.forEach((m, i) => {
    addTone(buf, i * 0.085, 0.42, midiToFreq(m), midiToFreq(m), 0.38, 'bell', 0.005, 0.2);
  });
  addTone(buf, 0.55, 0.7, midiToFreq(72), midiToFreq(72), 0.3, 'triangle', 0.01, 0.35);
  addTone(buf, 0.55, 0.7, midiToFreq(76), midiToFreq(76), 0.25, 'triangle', 0.01, 0.35);
  addTone(buf, 0.55, 0.7, midiToFreq(79), midiToFreq(79), 0.25, 'triangle', 0.01, 0.35);
  writeWav('lap-bonus.wav', buf);
}

// 4. popup.wav
{
  const buf = createBuffer(0.45);
  addTone(buf, 0.0, 0.16, 360, 740, 0.42, 'triangle', 0.006, 0.06);
  addTone(buf, 0.12, 0.28, 740, 1046, 0.4, 'bell', 0.005, 0.16);
  writeWav('popup.wav', buf);
}

// 5. correct.wav
{
  const buf = createBuffer(0.85);
  addTone(buf, 0.0, 0.22, midiToFreq(76), midiToFreq(76), 0.5, 'bell', 0.004, 0.1);
  addTone(buf, 0.13, 0.22, midiToFreq(79), midiToFreq(79), 0.5, 'bell', 0.004, 0.1);
  addTone(buf, 0.26, 0.55, midiToFreq(84), midiToFreq(84), 0.55, 'bell', 0.005, 0.32);
  addTone(buf, 0.26, 0.55, midiToFreq(72), midiToFreq(72), 0.25, 'triangle', 0.005, 0.32);
  writeWav('correct.wav', buf);
}

// 6. wrong.wav
{
  const buf = createBuffer(0.75);
  addTone(buf, 0.0, 0.26, 310, 270, 0.42, 'saw', 0.01, 0.08);
  addTone(buf, 0.24, 0.45, 250, 175, 0.45, 'saw', 0.01, 0.18);
  writeWav('wrong.wav', buf);
}

// 7. buzzer.wav
{
  const buf = createBuffer(0.45);
  addTone(buf, 0.0, 0.38, 660, 660, 0.42, 'square', 0.004, 0.08);
  addTone(buf, 0.0, 0.38, 880, 880, 0.35, 'bell', 0.004, 0.12);
  writeWav('buzzer.wav', buf);
}

// 8. countdown.wav
{
  const buf = createBuffer(0.22);
  addTone(buf, 0.0, 0.18, 880, 860, 0.48, 'marimba', 0.003, 0.08);
  writeWav('countdown.wav', buf);
}

// 9. rps-reveal.wav
{
  const buf = createBuffer(0.75);
  addKick(buf, 0.0, 0.65);
  addSnare(buf, 0.02, 0.45);
  addTone(buf, 0.03, 0.45, midiToFreq(67), midiToFreq(67), 0.35, 'saw', 0.005, 0.2);
  addTone(buf, 0.03, 0.45, midiToFreq(72), midiToFreq(72), 0.38, 'bell', 0.005, 0.22);
  addTone(buf, 0.15, 0.55, midiToFreq(79), midiToFreq(79), 0.45, 'bell', 0.005, 0.3);
  writeWav('rps-reveal.wav', buf);
}

// 10. steal.wav
{
  const buf = createBuffer(0.8);
  [79, 76, 73, 70, 67].forEach((m, i) => {
    addTone(buf, i * 0.09, 0.15, midiToFreq(m), midiToFreq(m - 1), 0.38, 'triangle', 0.005, 0.06);
  });
  addTone(buf, 0.48, 0.28, 420, 920, 0.4, 'sine', 0.008, 0.1);
  writeWav('steal.wav', buf);
}

// 11. shield.wav
{
  const buf = createBuffer(0.7);
  addTone(buf, 0.0, 0.55, 587, 1174, 0.38, 'bell', 0.01, 0.3);
  addTone(buf, 0.08, 0.55, 880, 1760, 0.3, 'sine', 0.01, 0.3);
  writeWav('shield.wav', buf);
}

// 12. bonus.wav
{
  const buf = createBuffer(0.95);
  [72, 76, 79, 84, 88].forEach((m, i) => {
    addTone(buf, i * 0.075, 0.38, midiToFreq(m), midiToFreq(m), 0.42, 'bell', 0.004, 0.22);
  });
  writeWav('bonus.wav', buf);
}

// 13. roulette-tick.wav
{
  const buf = createBuffer(0.08);
  addTone(buf, 0.0, 0.055, 1100, 620, 0.45, 'marimba', 0.001, 0.025);
  writeWav('roulette-tick.wav', buf);
}

// 14. roulette-win.wav
{
  const buf = createBuffer(1.25);
  const seq = [65, 69, 72, 77, 81, 84];
  seq.forEach((m, i) => {
    addTone(buf, i * 0.08, 0.45, midiToFreq(m), midiToFreq(m), 0.38, 'bell', 0.005, 0.22);
  });
  addKick(buf, 0.48, 0.5);
  addTone(buf, 0.48, 0.72, midiToFreq(77), midiToFreq(77), 0.35, 'triangle', 0.01, 0.35);
  addTone(buf, 0.48, 0.72, midiToFreq(84), midiToFreq(84), 0.35, 'bell', 0.01, 0.35);
  writeWav('roulette-win.wav', buf);
}

// 15. island.wav
{
  const buf = createBuffer(1.0);
  addNoiseBurst(buf, 0.0, 0.5, 0.22, 0.15);
  [64, 62, 60, 55].forEach((m, i) => {
    addTone(buf, 0.1 + i * 0.16, 0.24, midiToFreq(m), midiToFreq(m), 0.42, 'marimba', 0.005, 0.1);
  });
  writeWav('island.wav', buf);
}

// 16. fever.wav
{
  const buf = createBuffer(1.5);
  addTone(buf, 0.0, 0.55, 260, 1046, 0.36, 'saw', 0.01, 0.1);
  [72, 76, 79, 84].forEach((m, i) => {
    addTone(buf, 0.52 + i * 0.07, 0.8, midiToFreq(m), midiToFreq(m), 0.35, 'bell', 0.005, 0.4);
  });
  addKick(buf, 0.52, 0.65);
  addSnare(buf, 0.68, 0.45);
  addKick(buf, 0.84, 0.65);
  writeWav('fever.wav', buf);
}

// 17. emoji.wav
{
  const buf = createBuffer(0.16);
  addTone(buf, 0.0, 0.12, 520, 980, 0.32, 'sine', 0.004, 0.05);
  writeWav('emoji.wav', buf);
}

// 18. fanfare.wav (Awards Ceremony!)
{
  const buf = createBuffer(2.8);
  const fanfare = [
    [0.0, 0.18, 60],
    [0.18, 0.18, 60],
    [0.36, 0.18, 60],
    [0.54, 0.48, 67],
    [1.04, 0.22, 64],
    [1.26, 0.22, 67],
    [1.50, 1.15, 72],
  ];
  fanfare.forEach(([t, d, m]) => {
    addTone(buf, t, d, midiToFreq(m), midiToFreq(m), 0.36, 'saw', 0.008, 0.08);
    addTone(buf, t, d, midiToFreq(m + 12), midiToFreq(m + 12), 0.32, 'bell', 0.006, 0.12);
    addTone(buf, t, d, midiToFreq(m - 12), midiToFreq(m - 12), 0.25, 'triangle', 0.008, 0.1);
  });
  // Harmony chord at climax
  [76, 79, 84].forEach((m) => {
    addTone(buf, 1.5, 1.2, midiToFreq(m), midiToFreq(m), 0.25, 'bell', 0.01, 0.5);
  });
  addKick(buf, 0.54, 0.6);
  addSnare(buf, 1.04, 0.4);
  addKick(buf, 1.5, 0.7);
  addNoiseBurst(buf, 1.52, 0.55, 0.22, 0.6);
  writeWav('fanfare.wav', buf);
}

// 19. bgm-normal.wav (Cheerful 8-bar looping party board game theme, 124 BPM)
{
  const bpm = 124;
  const stepDur = 60 / bpm / 2; // eighth note
  const totalSteps = 64; // 8 bars of 4/4
  const buf = createBuffer(totalSteps * stepDur);

  // Progression: C - G - Am - F - C - G - F - G
  const bassRoot = [48, 43, 45, 41, 48, 43, 41, 43];
  const chords = [
    [60, 64, 67],
    [59, 62, 67],
    [60, 64, 69],
    [60, 65, 69],
    [60, 64, 67],
    [59, 62, 67],
    [60, 65, 69],
    [59, 62, 67],
  ];
  // Catchy playful marimba melody (64 eighth-note steps, null = rest)
  const melody = [
    72, null, 76, 79, 76, null, 72, null,
    74, null, 79, 76, 74, null, 71, null,
    72, null, 76, 81, 79, 76, 72, null,
    77, null, 76, 74, 72, null, 69, null,
    72, 74, 76, 79, 84, null, 79, null,
    79, 76, 74, 71, 74, null, 79, null,
    81, null, 79, 77, 76, null, 72, 74,
    76, null, 74, 71, 72, null, null, null,
  ];

  for (let s = 0; s < totalSteps; s++) {
    const t = s * stepDur;
    const bar = Math.floor(s / 8);
    const beatInBar = s % 8;

    // Drums
    if (beatInBar === 0 || beatInBar === 4) addKick(buf, t, 0.34);
    if (beatInBar === 2 || beatInBar === 6) addSnare(buf, t, 0.16);
    addHiHat(buf, t, beatInBar % 2 === 0 ? 0.08 : 0.05);

    // Bouncy bass
    if (beatInBar === 0 || beatInBar === 3 || beatInBar === 4 || beatInBar === 6) {
      const n = beatInBar === 4 ? bassRoot[bar] + 7 : bassRoot[bar];
      addTone(buf, t, stepDur * 1.1, midiToFreq(n), midiToFreq(n), 0.24, 'triangle', 0.005, 0.06);
    }

    // Off-beat chord stabs
    if (beatInBar === 2 || beatInBar === 6) {
      chords[bar].forEach((c) => {
        addTone(buf, t, stepDur * 0.9, midiToFreq(c), midiToFreq(c), 0.08, 'sine', 0.006, 0.05);
      });
    }

    // Playful marimba lead
    const m = melody[s];
    if (m !== null) {
      addTone(buf, t, stepDur * 1.4, midiToFreq(m), midiToFreq(m), 0.22, 'marimba', 0.004, 0.08);
    }
  }
  writeWav('bgm-normal.wav', buf);
}

// 20. bgm-fever.wav (High-energy 8-bar Fever Time party disco loop, 146 BPM!)
{
  const bpm = 146;
  const stepDur = 60 / bpm / 2;
  const totalSteps = 64;
  const buf = createBuffer(totalSteps * stepDur);

  const bassRoot = [50, 50, 46, 48, 50, 50, 45, 48];
  const melody = [
    74, 77, 81, 77, 86, null, 84, 81,
    79, 81, 84, 81, 79, 77, 74, null,
    70, 74, 77, 81, 82, null, 81, 77,
    79, null, 81, 84, 86, null, 84, null,
    86, 84, 81, 77, 81, 84, 86, null,
    88, 86, 84, 81, 79, null, 77, null,
    81, null, 79, 77, 76, 77, 79, 81,
    84, 86, 88, 86, 84, null, 81, null,
  ];

  for (let s = 0; s < totalSteps; s++) {
    const t = s * stepDur;
    const bar = Math.floor(s / 8);
    const b = s % 8;

    // 4-on-the-floor disco beat!
    if (b % 2 === 0) addKick(buf, t, 0.42);
    if (b === 2 || b === 6) addSnare(buf, t, 0.24);
    addHiHat(buf, t, b % 2 === 1 ? 0.14 : 0.06);

    // Driving octave disco bass
    const bassNote = b % 2 === 0 ? bassRoot[bar] : bassRoot[bar] + 12;
    addTone(buf, t, stepDur * 0.85, midiToFreq(bassNote), midiToFreq(bassNote), 0.22, 'saw', 0.004, 0.04);

    // Sparkling synth lead
    const m = melody[s];
    if (m !== null) {
      addTone(buf, t, stepDur * 1.15, midiToFreq(m), midiToFreq(m), 0.18, 'bell', 0.003, 0.06);
      addTone(buf, t, stepDur * 0.9, midiToFreq(m), midiToFreq(m), 0.1, 'square', 0.003, 0.05);
    }
  }
  writeWav('bgm-fever.wav', buf);
}

console.log('All 20 audio assets generated successfully!');
