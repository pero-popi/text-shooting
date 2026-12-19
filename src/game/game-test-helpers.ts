// Shared by the tests of Game: game.test.ts, game-play.test.ts and
// preferences.test.ts. Each of them calls setupGameTests() once.
import { afterEach, beforeEach, vi } from 'vitest'
import { fakeBrowser } from 'wxt/testing/fake-browser'
import type { FighterId } from './actors/fighter-skins'
import { Game } from './game'
import type { CharBox, Measure } from './page/stage'
import type { SettingsStore } from './settings'
import { Sound, type SoundName } from './sound'

/**
 * A settings store for tests, which keeps what was saved
 */
export type FakeSettings = SettingsStore & {
  /** Last saved sound setting, if any */
  savedSound: boolean | undefined
  /** Last saved fighter, if any */
  savedFighter: FighterId | undefined
}

/**
 * Create a settings store for tests. A saved value arrives from the given
 * promise; without one it never arrives, as if the browser were slow.
 * @param saved Saved values, as promises the test can resolve when it wants
 * @returns The store
 */
export function fakeSettings (saved: { soundEnabled?: Promise<boolean>, fighter?: Promise<FighterId | undefined> } = {}): FakeSettings {
  const store: FakeSettings = {
    savedSound: undefined,
    savedFighter: undefined,
    loadSoundEnabled: () => saved.soundEnabled ?? new Promise<boolean>(() => {}),
    loadFighter: () => saved.fighter ?? new Promise<FighterId | undefined>(() => {}),
    saveSoundEnabled: async (enabled) => {
      store.savedSound = enabled
    },
    saveFighter: async (id) => {
      store.savedFighter = id
    }
  }
  return store
}

/**
 * Where each kind of element is on screen. happy-dom does not lay out
 * elements, so tests decide the positions by tag name.
 */
export type Layout = Record<string, [left: number, top: number, size: number]>

export const FAR_AWAY: [number, number, number] = [-1000, -1000, 1]

/**
 * Size of enemy shots that leaves the screen at once: an enemy shot starts
 * with its centre on its character, so a 1000px box sticks out above the
 * screen and is removed on its first frame
 */
const OFF_SCREEN_SHOT: [number, number, number] = [0, 0, 1000]

export let layout: Layout

const visible: CharBox = { top: 10, bottom: 30, width: 10, height: 20 }
export const measure: Measure = { char: () => visible, viewportHeight: () => 800 }

/**
 * Sound that records what would be heard instead of playing it: nothing
 * while sound is off
 */
export class RecordingSound extends Sound {
  played: SoundName[] = []

  override play (name: SoundName): void {
    if (this.enabled) {
      this.played.push(name)
    }
  }
}

// The current test's parts. Tests read them; to replace one, they call the
// use... function below, because an imported variable cannot be assigned.
export let sound: RecordingSound
export let randomCalls: number
export let game: Game | undefined
export let settings: FakeSettings

/**
 * Use this game in the current test; it is cleaned up after the test
 * @param next Game
 * @returns The same game
 */
export function useGame (next: Game): Game {
  game = next
  return next
}

/**
 * Use this sound in the current test
 * @param next Sound
 */
export function useSound (next: RecordingSound): void {
  sound = next
}

/**
 * Use this settings store in the current test
 * @param next Settings store
 * @returns The same store
 */
export function useSettings (next: FakeSettings): FakeSettings {
  settings = next
  return next
}

/**
 * Make enemy shots from now on hit the fighter on their first frame: the
 * characters sit on the fighter, and shots fired from them stay on screen
 */
export function enemyShotsHit (): void {
  layout['ts-char'] = layout['ts-fighter']!
  layout['ts-enemy-shot'] = [0, 0, 20]
}

/**
 * Count the random numbers from now on
 */
export function resetRandomCalls (): void {
  randomCalls = 0
}

/**
 * Create a game on a page with the given number of characters
 */
export function createGame (chars = 20): Game {
  document.body.innerHTML = `<p>${'あ'.repeat(chars)}</p>`
  game = new Game({
    settings,
    measure,
    sound,
    random: () => {
      randomCalls++
      return 0.5
    }
  })
  return game
}

/**
 * Advance timers and animation frames together
 */
export function advance (ms: number): void {
  for (let elapsed = 0; elapsed < ms; elapsed += 16) {
    vi.advanceTimersByTime(16)
  }
}

export const barText = (selector: string) => game!.bar.root.querySelector(selector)!.textContent

export const centerText = (selector: string) => game!.center.root.querySelector(selector)!.textContent

export const key = (type: 'keydown' | 'keyup', code: string) => document.dispatchEvent(new KeyboardEvent(type, { code }))

/**
 * Prepare each test of the file: fake timers, a recording sound that is on,
 * empty settings and the layout above. Call once at the top of a test file.
 */
export function setupGameTests (): void {
  beforeEach(() => {
    vi.useFakeTimers()
    sound = new RecordingSound()
    // Most tests check which sounds play, so they start with sound on
    sound.setEnabled(true)
    fakeBrowser.reset()
    settings = fakeSettings()
    randomCalls = 0
    layout = {
      'ts-char': [100, 100, 10],
      'ts-fighter-shot': [100, 100, 10],
      'ts-fighter': [400, 400, 20],
      'ts-item': FAR_AWAY,
      'ts-enemy-shot': OFF_SCREEN_SHOT
    }
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const [left, top, size] = layout[this.tagName.toLowerCase()] ?? [0, 0, 0]
      return new DOMRect(left, top, size, size)
    })
  })

  afterEach(() => {
    game?.dispose()
    game = undefined
    vi.restoreAllMocks()
    vi.useRealTimers()
    document.body.innerHTML = ''
    document.body.className = ''
  })
}
