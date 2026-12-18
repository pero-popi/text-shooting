// Writes the game's sound effects to src/public/sounds/*.wav.
// Every sound is made here from simple waves, so the project owns them
// outright. Run with `npm run sounds` after changing a sound, and commit
// the WAV files. The same script always writes the same files.
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const RATE = 22050

/**
 * Random numbers from a fixed seed, so noise is the same every time
 */
function seeded (seed) {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 2 ** 32
  }
}

const WAVES = {
  square: (phase) => (phase % 1 < 0.5 ? 1 : -1),
  pulse: (phase) => (phase % 1 < 0.25 ? 1 : -1),
  triangle: (phase) => 1 - 4 * Math.abs((phase % 1) - 0.5),
  sine: (phase) => Math.sin(2 * Math.PI * phase)
}

/**
 * One tone. Pitch and loudness move in a straight line from start to end.
 * @param {object} tone
 * @param {number} tone.at Start time in seconds
 * @param {number} tone.length Length in seconds
 * @param {keyof WAVES | 'noise'} tone.wave Wave shape
 * @param {number} [tone.from] Pitch at the start in Hz (not used by noise)
 * @param {number} [tone.to] Pitch at the end in Hz
 * @param {number} [tone.volume] Loudness at the start, 0 to 1
 * @param {number} [tone.fade] Loudness at the end, as a share of volume
 * @param {number} [tone.seed] Seed of the noise
 * @param {number} [tone.hold] Samples each noise value is held (lower = brighter)
 */
function tone ({ at, length, wave, from = 440, to = from, volume = 0.5, fade = 0, seed = 1, hold = 1 }) {
  return { at, length, wave, from, to, volume, fade, seed, hold }
}

/**
 * Render tones into samples between -1 and 1
 */
function render (length, tones) {
  const samples = new Float32Array(Math.round(length * RATE))
  for (const t of tones) {
    const start = Math.round(t.at * RATE)
    const count = Math.round(t.length * RATE)
    const random = seeded(t.seed)
    let phase = 0
    let noise = 0
    for (let i = 0; i < count && start + i < samples.length; i++) {
      const progress = i / count
      const pitch = t.from + (t.to - t.from) * progress
      phase += pitch / RATE
      let value
      if (t.wave === 'noise') {
        if (i % t.hold === 0) noise = random() * 2 - 1
        value = noise
      } else {
        value = WAVES[t.wave](phase)
      }
      // Short ramps at both ends stop clicks
      const ramp = Math.min(1, i / (RATE * 0.003), (count - i) / (RATE * 0.005))
      const loudness = t.volume * (1 - (1 - t.fade) * progress)
      samples[start + i] += value * loudness * ramp
    }
  }
  return samples
}

/**
 * A note's pitch in Hz from its MIDI number
 */
const note = (midi) => 440 * 2 ** ((midi - 69) / 12)

/**
 * Notes played one after another
 */
function melody (notes, { wave = 'square', step = 0.1, gap = 0.01, volume = 0.3, fade = 0.6, start = 0 } = {}) {
  let at = start
  return notes.map((entry) => {
    const [midi, beats = 1] = Array.isArray(entry) ? entry : [entry]
    const length = step * beats
    const result = tone({ at, length: length - gap, wave, from: note(midi), volume, fade })
    at += length
    return result
  })
}

const SOUNDS = {
  // Fighter's shot: a quick falling zap
  shot: render(0.12, [
    tone({ at: 0, length: 0.12, wave: 'pulse', from: 1800, to: 500, volume: 0.22, fade: 0.1 })
  ]),
  // A character destroyed: a short crunch
  destroy: render(0.15, [
    tone({ at: 0, length: 0.15, wave: 'noise', volume: 0.35, fade: 0, seed: 7, hold: 3 }),
    tone({ at: 0, length: 0.1, wave: 'square', from: 300, to: 120, volume: 0.18, fade: 0 })
  ]),
  // The fighter is hit: a low falling buzz
  hit: render(0.28, [
    tone({ at: 0, length: 0.28, wave: 'square', from: 220, to: 60, volume: 0.35, fade: 0.1 }),
    tone({ at: 0, length: 0.2, wave: 'noise', volume: 0.2, fade: 0, seed: 11, hold: 6 })
  ]),
  // Bomb: a big rumbling blast
  bomb: render(1.0, [
    tone({ at: 0, length: 1.0, wave: 'noise', volume: 0.3, fade: 0, seed: 3, hold: 2 }),
    tone({ at: 0.05, length: 0.95, wave: 'noise', volume: 0.2, fade: 0, seed: 5, hold: 12 }),
    tone({ at: 0, length: 0.6, wave: 'triangle', from: 120, to: 40, volume: 0.25, fade: 0 })
  ]),
  // Item picked up: three rising notes
  item: render(0.42, melody([72, 76, 79, [84, 1.5]], { wave: 'pulse', step: 0.08, volume: 0.25, fade: 0.5 })),
  // Game start: a short bright fanfare
  start: render(1.25, [
    ...melody([67, 72, 76, 79, [84, 3]], { step: 0.12, volume: 0.22, fade: 0.7 }),
    ...melody([55, 60, 64, 67, [72, 3]], { wave: 'triangle', step: 0.12, volume: 0.3, fade: 0.7 })
  ]),
  // Game over: a slow falling tune
  'game-over': render(1.65, [
    ...melody([72, 71, 69, 67, 64, [60, 4]], { step: 0.16, volume: 0.22, fade: 0.6 }),
    ...melody([60, 59, 57, 55, 52, [48, 4]], { wave: 'triangle', step: 0.16, volume: 0.3, fade: 0.6 })
  ])
}

/**
 * 16-bit mono WAV file
 */
function wav (samples) {
  const data = Buffer.alloc(samples.length * 2)
  samples.forEach((value, i) => {
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, value)) * 32767), i * 2)
  })
  const header = Buffer.alloc(44)
  header.write('RIFF', 0, 'ascii')
  header.writeUInt32LE(36 + data.length, 4)
  header.write('WAVE', 8, 'ascii')
  header.write('fmt ', 12, 'ascii')
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20) // PCM
  header.writeUInt16LE(1, 22) // mono
  header.writeUInt32LE(RATE, 24)
  header.writeUInt32LE(RATE * 2, 28)
  header.writeUInt16LE(2, 32)
  header.writeUInt16LE(16, 34)
  header.write('data', 36, 'ascii')
  header.writeUInt32LE(data.length, 40)
  return Buffer.concat([header, data])
}

mkdirSync(resolve(root, 'src/public/sounds'), { recursive: true })

for (const [name, samples] of Object.entries(SOUNDS)) {
  const out = resolve(root, 'src/public/sounds', `${name}.wav`)
  writeFileSync(out, wav(samples))
  const peak = samples.reduce((max, value) => Math.max(max, Math.abs(value)), 0)
  console.log(`${out} (${(samples.length / RATE).toFixed(2)} s, peak ${peak.toFixed(2)})`)
}
