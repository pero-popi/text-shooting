import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { fakeBrowser } from 'wxt/testing/fake-browser'
import Game from './game'
import type { FighterId } from './fighter-skins'
import { loadFighter, loadSoundEnabled } from './settings'
import Sound, { type SoundName } from './sound'
import type { CharBox, Measure } from './stage'

/**
 * Where each kind of element is on screen. happy-dom does not lay out
 * elements, so tests decide the positions by tag name.
 */
type Layout = Record<string, [left: number, top: number, size: number]>

const FAR_AWAY: [number, number, number] = [-1000, -1000, 1]

let layout: Layout

const visible: CharBox = { top: 10, bottom: 30, width: 10, height: 20 }
const measure: Measure = { char: () => visible, viewportHeight: () => 800 }

/**
 * Sound that records what would be heard instead of playing it: nothing
 * while sound is off
 */
class RecordingSound extends Sound {
  played: SoundName[] = []

  override play (name: SoundName): void {
    if (this.enabled) {
      this.played.push(name)
    }
  }
}

let sound: RecordingSound
let randomCalls: number
let game: Game | undefined

/**
 * Create a game on a page with the given number of characters
 */
function createGame (chars = 20): Game {
  document.body.innerHTML = `<p>${'あ'.repeat(chars)}</p>`
  game = new Game({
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
function advance (ms: number): void {
  for (let elapsed = 0; elapsed < ms; elapsed += 16) {
    vi.advanceTimersByTime(16)
  }
}

const barText = (selector: string) => game!.bar.root.querySelector(selector)!.textContent

const centerText = (selector: string) => game!.center.root.querySelector(selector)!.textContent

const key = (type: 'keydown' | 'keyup', code: string) => document.dispatchEvent(new KeyboardEvent(type, { code }))

beforeEach(() => {
  vi.useFakeTimers()
  sound = new RecordingSound()
  // Most tests check which sounds play, so they start with sound on
  sound.setEnabled(true)
  fakeBrowser.reset()
  randomCalls = 0
  layout = {
    char: [100, 100, 10],
    'shot-fighter': [100, 100, 10],
    fighter: [400, 400, 20],
    item: FAR_AWAY,
    'shot-enemy': FAR_AWAY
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

describe('starting', () => {
  test('a game starts with score 0, life 10 and 3 bombs, and plays the start sound', () => {
    const game = createGame()
    expect(game.start()).toBe(true)
    expect(game.state).toMatchObject({ phase: 'playing', score: 0, life: 10, bombs: 3, shotLevel: 1 })
    expect(barText('.score span')).toBe('0')
    expect(barText('.count')).toBe('10/10')
    expect(barText('.bombs')).toBe('💥💥💥')
    expect(document.querySelectorAll('char')).toHaveLength(20)
    expect(document.querySelector('fighter')).not.toBeNull()
    expect(sound.played).toEqual(['start'])
  })

  test('the game is launched waiting, with the start screen in the middle and the focus on Start game', () => {
    const game = createGame()
    expect(game.state.phase).toBe('idle')
    expect(document.querySelectorAll('text-shooting-center')).toHaveLength(1)
    expect(game.center.mode).toBe('start')
    expect(game.center.choosing).toBe(false)
    expect(game.center.root.activeElement).toBe(game.center.startButton)
    expect(barText('.hint')).toBe('画面中央の［ゲーム開始］で始まります。')
  })

  test('Start game on the start screen starts the game and hides the start screen', () => {
    const game = createGame()
    game.center.startButton.click()
    expect(game.state.phase).toBe('playing')
    expect(game.center.mode).toBe('hidden')
    expect(game.bar.root.querySelector<HTMLElement>('.hint')!.hidden).toBe(true)
  })

  test('starting while playing is ignored', () => {
    const game = createGame()
    game.start()
    expect(game.start()).toBe(false)
    expect(document.querySelectorAll('fighter')).toHaveLength(1)
  })

  test('the first destroyed enemy gives a score of 1', () => {
    const game = createGame(1)
    game.start()
    key('keydown', 'KeyZ')
    expect(game.state.score).toBe(1)
    expect(barText('.score span')).toBe('1')
    // Like v1.0.0, the shots move (and hit) before the shot sound plays
    expect(sound.played).toEqual(['start', 'damage1', 'shot'])
  })
})

describe('resetting', () => {
  test('reset puts the text back and keeps the control bar', () => {
    const game = createGame(3)
    game.start()
    expect(game.reset()).toBe(true)
    expect(game.state.phase).toBe('idle')
    expect(document.querySelector('p')!.outerHTML).toBe('<p>あああ</p>')
    expect(document.querySelectorAll('text-shooting-bar')).toHaveLength(1)
    expect(game.center.mode).toBe('start')
    expect(game.center.root.activeElement).toBe(game.center.startButton)
    expect(game.bar.resetButton.disabled).toBe(true)
    expect(document.querySelector('fighter')).toBeNull()
    expect(document.body.classList.contains('is-active')).toBe(false)
  })

  test('the reset button resets the game', () => {
    const game = createGame()
    game.start()
    game.bar.resetButton.click()
    expect(game.state.phase).toBe('idle')
  })

  test('reset while waiting is ignored', () => {
    const game = createGame()
    expect(game.reset()).toBe(false)
  })

  test('a warned enemy shot does nothing after reset', () => {
    layout['shot-enemy'] = layout.fighter!
    const game = createGame()
    game.start()
    expect(document.querySelectorAll('char.is-fire')).toHaveLength(1)
    game.reset()
    advance(2000)
    expect(document.querySelectorAll('shot-enemy')).toHaveLength(0)
    expect(sound.played).not.toContain('damage2')
  })

  test('an item on screen does nothing after reset and a new start', () => {
    const game = createGame(300)
    game.start()
    // Fire until 200 enemies are destroyed and an item appears
    key('keydown', 'KeyZ')
    advance(7000)
    key('keyup', 'KeyZ')
    expect(document.querySelectorAll('item')).toHaveLength(1)

    game.reset()
    game.start()
    // The item would now touch the fighter
    layout.item = layout.fighter!
    advance(2000)

    expect(document.querySelectorAll('item')).toHaveLength(0)
    expect(game.state).toMatchObject({ bombs: 3, life: 10, shotLevel: 1 })
    expect(sound.played.filter((name) => name === 'item')).toHaveLength(0)
  })

  test('starting right after a reset attacks once every 300ms, not twice', () => {
    const game = createGame()
    game.start()
    advance(100)
    game.reset()
    game.start()
    randomCalls = 0
    advance(3000)
    // About 3000 / 300 = 10 attacks; a doubled chain would make about 20
    expect(randomCalls).toBeGreaterThanOrEqual(9)
    expect(randomCalls).toBeLessThanOrEqual(11)
  })
})

describe('playing', () => {
  test('a hit lowers life and shot level, and plays the damage sound', () => {
    const game = createGame()
    game.start()
    layout['shot-enemy'] = layout.fighter!
    advance(520)
    expect(game.state.life).toBe(9)
    expect(game.state.shotLevel).toBe(0)
    expect(barText('.count')).toBe('9/10')
    expect(sound.played).toContain('damage2')
  })

  test('a hidden fighter takes no damage', () => {
    const game = createGame()
    game.start()
    document.dispatchEvent(new MouseEvent('mouseout'))
    layout['shot-enemy'] = layout.fighter!
    advance(2000)
    expect(game.state.life).toBe(10)
  })

  test('a bomb destroys the enemies on screen without adding to the score', () => {
    const game = createGame(5)
    game.start()
    key('keydown', 'KeyX')
    expect(game.state.bombs).toBe(2)
    expect(game.state.score).toBe(0)
    expect(document.querySelectorAll('char.is-hide')).toHaveLength(5)
    expect(document.body.classList.contains('is-bomber')).toBe(true)
    expect(sound.played).toContain('bom')
    advance(500)
    expect(document.body.classList.contains('is-bomber')).toBe(false)
  })

  test('without bombs, X does nothing', () => {
    const game = createGame()
    game.start()
    key('keydown', 'KeyX')
    key('keydown', 'KeyX')
    key('keydown', 'KeyX')
    key('keydown', 'KeyX')
    expect(game.state.bombs).toBe(0)
    expect(sound.played.filter((name) => name === 'bom')).toHaveLength(3)
  })

  test('the fighter fires every 100ms while Z is held', () => {
    const game = createGame(300)
    game.start()
    key('keydown', 'KeyZ')
    vi.advanceTimersByTime(250)
    key('keyup', 'KeyZ')
    vi.advanceTimersByTime(1000)
    expect(sound.played.filter((name) => name === 'shot')).toHaveLength(3)
  })
})

describe('game over', () => {
  test('losing the last life shows the game over panel with the score', () => {
    const game = createGame(300)
    game.start()
    key('keydown', 'KeyZ')
    key('keyup', 'KeyZ')
    layout['shot-enemy'] = layout.fighter!
    advance(5000)
    expect(game.state.phase).toBe('gameover')
    expect(game.state.life).toBe(0)
    expect(game.center.mode).toBe('gameover')
    expect(centerText('.over-title')).toBe('GAME OVER')
    expect(centerText('.score')).toBe('3')
    expect(game.center.root.activeElement).toBe(game.center.againButton)
    expect(document.querySelectorAll('text-shooting-bar')).toHaveLength(1)
    expect(barText('.count')).toBe('0/10')
    expect(barText('.hint')).toBe('もう一度遊ぶには［リセット］を押します。')
    expect(game.bar.resetButton.disabled).toBe(false)
    expect(document.querySelector('fighter')!.classList.contains('is-hide')).toBe(true)
    expect(sound.played).toContain('dead')
  })

  test('Play again resets the game and goes back to the start screen', () => {
    const game = createGame(3)
    game.start()
    layout['shot-enemy'] = layout.fighter!
    advance(5000)
    expect(game.state.phase).toBe('gameover')
    game.center.againButton.click()
    expect(game.state.phase).toBe('idle')
    expect(game.center.mode).toBe('start')
    expect(document.querySelector('p')!.outerHTML).toBe('<p>あああ</p>')
    expect(document.querySelector('fighter')).toBeNull()
  })

  test('after game over, new attacks stop and keys do nothing', () => {
    const game = createGame()
    game.start()
    layout['shot-enemy'] = layout.fighter!
    advance(5000)
    expect(game.state.phase).toBe('gameover')
    randomCalls = 0
    advance(3000)
    expect(randomCalls).toBe(0)
    key('keydown', 'KeyX')
    expect(game.state.bombs).toBe(3)
  })

  test('starting is ignored after game over until reset', () => {
    const game = createGame()
    game.start()
    layout['shot-enemy'] = layout.fighter!
    advance(5000)
    expect(game.start()).toBe(false)
    game.reset()
    expect(game.center.mode).toBe('start')
    layout['shot-enemy'] = FAR_AWAY
    expect(game.start()).toBe(true)
    expect(game.state).toMatchObject({ phase: 'playing', score: 0, life: 10, bombs: 3 })
  })
})

describe('dispose', () => {
  test.each(['idle', 'playing', 'gameover'] as const)('leaves nothing behind when called while %s', (phase) => {
    const game = createGame(300)
    if (phase !== 'idle') {
      game.start()
      key('keydown', 'KeyZ')
      advance(200)
    }
    if (phase === 'gameover') {
      layout['shot-enemy'] = layout.fighter!
      advance(5000)
      expect(game.state.phase).toBe('gameover')
    }
    game.dispose()
    expect(game.activeTasks).toBe(0)
    expect(vi.getTimerCount()).toBe(0)
    expect(document.querySelectorAll('text-shooting-bar, text-shooting-center, fighter, shot-fighter, shot-enemy, item, wrap, char')).toHaveLength(0)
    expect(document.body.className).toBe('')

    const played = sound.played.length
    key('keydown', 'KeyZ')
    document.dispatchEvent(new MouseEvent('mousemove'))
    advance(1000)
    expect(sound.played).toHaveLength(played)
  })
})

describe('onStart', () => {
  test('is called after a game starts, but not when starting is ignored', () => {
    document.body.innerHTML = '<p>あ</p>'
    const onStart = vi.fn()
    game = new Game({ measure, sound, onStart })
    game.start()
    game.start()
    expect(onStart).toHaveBeenCalledTimes(1)
  })
})

describe('the End button', () => {
  test.each(['idle', 'playing', 'gameover'] as const)('cleans up everything when pressed while %s', (phase) => {
    const onEnd = vi.fn()
    document.body.innerHTML = `<p>${'あ'.repeat(300)}</p>`
    game = new Game({ measure, sound, random: () => 0.5, onEnd })
    if (phase !== 'idle') {
      game.start()
      key('keydown', 'KeyZ')
      advance(200)
    }
    if (phase === 'gameover') {
      layout['shot-enemy'] = layout.fighter!
      advance(5000)
      expect(game.state.phase).toBe('gameover')
    }
    game.bar.endButton.click()
    expect(onEnd).toHaveBeenCalledTimes(1)
    expect(game.activeTasks).toBe(0)
    expect(vi.getTimerCount()).toBe(0)
    expect(document.querySelectorAll('text-shooting-bar, text-shooting-center, fighter, shot-fighter, shot-enemy, item, wrap, char')).toHaveLength(0)
    expect(document.querySelector('p')!.textContent).toBe('あ'.repeat(300))
    expect(document.body.className).toBe('')
  })
})

describe('keys while playing', () => {
  /**
   * Press a key on a target and report whether the page could see it
   */
  function press (target: EventTarget, code: string, init: KeyboardEventInit = {}) {
    const event = new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true, ...init })
    target.dispatchEvent(event)
    return event
  }

  test('starting takes the focus off a search field', () => {
    const game = createGame(300)
    document.body.insertAdjacentHTML('beforeend', '<input id="search">')
    const input = document.querySelector<HTMLInputElement>('#search')!
    input.focus()
    expect(document.activeElement).toBe(input)
    game.start()
    expect(document.activeElement).not.toBe(input)
  })

  test('Z in a focused input fires a shot, and the input never sees the key', () => {
    const game = createGame(300)
    document.body.insertAdjacentHTML('beforeend', '<input id="search">')
    const input = document.querySelector<HTMLInputElement>('#search')!
    const seenByPage = vi.fn()
    input.addEventListener('keydown', seenByPage)
    game.start()
    input.focus()
    const event = press(input, 'KeyZ')
    expect(event.defaultPrevented).toBe(true)
    expect(seenByPage).not.toHaveBeenCalled()
    expect(sound.played).toContain('shot')
  })

  test('X in a focused input uses a bomb, and the input never sees the key', () => {
    const game = createGame()
    document.body.insertAdjacentHTML('beforeend', '<input id="search">')
    const input = document.querySelector<HTMLInputElement>('#search')!
    game.start()
    input.focus()
    expect(press(input, 'KeyX').defaultPrevented).toBe(true)
    expect(game.state.bombs).toBe(2)
  })

  test.each(['ctrlKey', 'metaKey', 'altKey'] as const)('Z with %s is left to the page', (modifier) => {
    const game = createGame(300)
    game.start()
    const event = press(document.body, 'KeyZ', { [modifier]: true })
    expect(event.defaultPrevented).toBe(false)
    expect(sound.played).not.toContain('shot')
  })

  test('other keys are left to the page', () => {
    const game = createGame()
    game.start()
    expect(press(document.body, 'KeyS', { shiftKey: true }).defaultPrevented).toBe(false)
    expect(game.state.phase).toBe('playing')
  })

  test('while waiting, Z, X, Shift+S and Shift+R are left to the page', () => {
    const game = createGame()
    for (const [code, shiftKey] of [['KeyZ', false], ['KeyX', false], ['KeyS', true], ['KeyR', true]] as const) {
      expect(press(document.body, code, { shiftKey }).defaultPrevented).toBe(false)
    }
    expect(game.state.phase).toBe('idle')
  })

  test('after game over, Z and X are left to the page', () => {
    const game = createGame()
    game.start()
    layout['shot-enemy'] = layout.fighter!
    advance(5000)
    expect(game.state.phase).toBe('gameover')
    expect(press(document.body, 'KeyZ').defaultPrevented).toBe(false)
    expect(press(document.body, 'KeyX').defaultPrevented).toBe(false)
  })

  test('after End, Z and X are left to the page', () => {
    const game = createGame()
    game.start()
    game.end()
    expect(press(document.body, 'KeyZ').defaultPrevented).toBe(false)
    expect(press(document.body, 'KeyX').defaultPrevented).toBe(false)
  })
})

describe('the mouse over the control bar', () => {
  const move = (target: EventTarget, type = 'mousemove') =>
    target.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: 50, clientY: 60 }))

  test('hides the fighter, and it comes back outside the bar', () => {
    const game = createGame(300)
    game.start()
    const fighter = document.querySelector('fighter')!
    move(game.bar.host, 'mouseover')
    move(game.bar.host)
    expect(fighter.classList.contains('is-hide')).toBe(true)
    move(document.querySelector('p')!, 'mouseover')
    expect(fighter.classList.contains('is-hide')).toBe(false)
  })

  test('the fighter neither fires nor takes damage while hidden over the bar', () => {
    const game = createGame(300)
    game.start()
    move(game.bar.host)
    key('keydown', 'KeyZ')
    expect(sound.played).not.toContain('shot')
    layout['shot-enemy'] = layout.fighter!
    advance(2000)
    expect(game.state.life).toBe(10)
  })

  test('the bar buttons still work while playing', () => {
    const game = createGame()
    game.start()
    move(game.bar.host)
    game.bar.resetButton.click()
    expect(game.state.phase).toBe('idle')
  })
})

describe('measuring the targets for shots', () => {
  /**
   * Hold Z long enough for the given number of fire rounds
   */
  const fireRounds = (rounds: number) => {
    key('keydown', 'KeyZ')
    vi.advanceTimersByTime(100 * rounds - 50)
    key('keyup', 'KeyZ')
  }

  test('fire rounds share one measurement while nothing moves', () => {
    const game = createGame(50)
    game.start()
    fireRounds(5)
    expect(sound.played.filter((name) => name === 'shot')).toHaveLength(5)
    expect(game.snapshotsTaken).toBe(1)
  })

  test('the page scrolling makes the next round measure again', () => {
    const game = createGame(50)
    game.start()
    fireRounds(2)
    document.dispatchEvent(new Event('scroll'))
    fireRounds(2)
    expect(game.snapshotsTaken).toBe(2)
  })

  test('a part of the page scrolling makes the next round measure again', () => {
    const game = createGame(50)
    game.start()
    fireRounds(2)
    document.querySelector('p')!.dispatchEvent(new Event('scroll'))
    fireRounds(2)
    expect(game.snapshotsTaken).toBe(2)
  })

  test('resizing the window makes the next round measure again', () => {
    const game = createGame(50)
    game.start()
    fireRounds(2)
    window.dispatchEvent(new Event('resize'))
    fireRounds(2)
    expect(game.snapshotsTaken).toBe(2)
  })

  test('updating the targets makes the next round measure again', () => {
    const game = createGame(50)
    game.start()
    fireRounds(2)
    game.refreshTargets()
    fireRounds(2)
    expect(game.snapshotsTaken).toBe(2)
  })

  test('a new game measures again', () => {
    const game = createGame(50)
    game.start()
    fireRounds(2)
    game.reset()
    game.start()
    fireRounds(2)
    expect(game.snapshotsTaken).toBe(2)
  })

  test('after scrolling, shots hit the characters where they are now', () => {
    const game = createGame(1)
    game.start()
    // The character is off the shot's path at first
    layout.char = FAR_AWAY
    fireRounds(1)
    advance(2000)
    expect(document.querySelector('char')!.classList.contains('is-hide')).toBe(false)
    // It scrolls into the shot's path
    layout.char = [100, 100, 10]
    document.dispatchEvent(new Event('scroll'))
    fireRounds(1)
    advance(2000)
    expect(document.querySelector('char')!.classList.contains('is-hide')).toBe(true)
  })
})

describe('reading the layout', () => {
  test('holding Z on a long page reads each character once, and moving things never', () => {
    const reads: Record<string, number> = {}
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const tag = this.tagName.toLowerCase()
      reads[tag] = (reads[tag] ?? 0) + 1
      const [left, top, size] = layout[tag] ?? [0, 0, 0]
      return new DOMRect(left, top, size, size)
    })
    const game = createGame(300)
    game.start()
    key('keydown', 'KeyZ')
    advance(2000)
    key('keyup', 'KeyZ')
    expect(sound.played.filter((name) => name === 'shot').length).toBeGreaterThanOrEqual(19)
    // One measurement of the 300 targets. Besides that, each enemy attack
    // (every 300ms) reads its character once to warn, and once more when it
    // fires. v1.1.0 read all 300 for every shot: 3 shots x 20 rounds x 300.
    const attacks = Math.ceil(2000 / 300) + 1
    expect(reads.char).toBeGreaterThanOrEqual(300)
    expect(reads.char).toBeLessThanOrEqual(300 + 2 * attacks)
    // The fighter and its shots are measured once per game
    expect(reads.fighter).toBe(1)
    expect(reads['shot-fighter']).toBe(1)
  })
})

describe('turning sound on and off', () => {
  /**
   * Let resolved promises run
   */
  const flush = async () => {
    for (let i = 0; i < 5; i++) await Promise.resolve()
  }

  const soundButton = () => game!.bar.soundButton

  beforeEach(() => {
    sound = new RecordingSound()
  })

  test('by default, no sound plays: not the start, nor shots', () => {
    const game = createGame()
    expect(soundButton().textContent).toBe('音 OFF')
    game.start()
    key('keydown', 'KeyZ')
    vi.advanceTimersByTime(250)
    key('keyup', 'KeyZ')
    advance(1000)
    expect(sound.played).toEqual([])
  })

  test('the sound button turns sound on, and sounds play after that', () => {
    const game = createGame()
    soundButton().click()
    expect(soundButton().textContent).toBe('音 ON')
    expect(soundButton().getAttribute('aria-pressed')).toBe('true')
    game.start()
    expect(sound.played).toEqual(['start'])
  })

  test('turning sound off while playing stops the sound, and nothing plays after that', () => {
    const game = createGame()
    soundButton().click()
    game.start()
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause')
    soundButton().click()
    expect(soundButton().textContent).toBe('音 OFF')
    expect(pause).toHaveBeenCalled()
    key('keydown', 'KeyZ')
    vi.advanceTimersByTime(250)
    key('keyup', 'KeyZ')
    expect(sound.played).toEqual(['start'])
  })

  test.each(['idle', 'playing', 'gameover'] as const)('pressing the button while %s does not change the game', (phase) => {
    const game = createGame(300)
    if (phase !== 'idle') game.start()
    if (phase === 'gameover') {
      layout['shot-enemy'] = layout.fighter!
      advance(5000)
    }
    expect(game.state.phase).toBe(phase)
    const before = game.state
    soundButton().click()
    soundButton().click()
    expect(game.state).toEqual(before)
  })

  test('the saved setting is used when it arrives', async () => {
    createGame()
    game!.dispose()
    game = new Game({ measure, sound, soundEnabled: Promise.resolve(true) })
    expect(soundButton().textContent).toBe('音 OFF')
    await flush()
    expect(sound.enabled).toBe(true)
    expect(soundButton().textContent).toBe('音 ON')
  })

  test('pressing the button before the saved setting arrives wins over it', async () => {
    const { promise, resolve } = Promise.withResolvers<boolean>()
    document.body.innerHTML = '<p>ab</p>'
    game = new Game({ measure, sound, soundEnabled: promise })
    soundButton().click()
    soundButton().click()
    resolve(true)
    await flush()
    expect(sound.enabled).toBe(false)
    expect(soundButton().textContent).toBe('音 OFF')
  })

  test('a setting that arrives after End is ignored', async () => {
    const { promise, resolve } = Promise.withResolvers<boolean>()
    document.body.innerHTML = '<p>ab</p>'
    game = new Game({ measure, sound, soundEnabled: promise })
    game.end()
    resolve(true)
    await flush()
    expect(sound.enabled).toBe(false)
  })

  test('the choice is saved for the next game', async () => {
    createGame()
    soundButton().click()
    await flush()
    expect(await loadSoundEnabled()).toBe(true)
    soundButton().click()
    await flush()
    expect(await loadSoundEnabled()).toBe(false)
  })
})

describe('choosing the fighter', () => {
  const flush = async () => {
    for (let i = 0; i < 5; i++) await Promise.resolve()
  }

  const bar = () => game!.bar
  const pick = (id: string) => bar().pickerButtons.find((button) => button.dataset.fighter === id)!.click()
  const fighterNode = () => document.querySelector<HTMLElement>('fighter')!

  /**
   * A game whose saved fighter arrives from the given promise
   */
  function gameWith (fighter: Promise<FighterId | undefined>, chars = 20): Game {
    document.body.innerHTML = `<p>${'あ'.repeat(chars)}</p>`
    game = new Game({ measure, sound, random: () => 0.5, fighter })
    return game
  }

  const center = () => game!.center
  const pickOnStart = (id: string) => center().pickerButtons.find((button) => button.dataset.fighter === id)!.click()

  test('a player who has never chosen sees the list on the start screen, not on the bar', async () => {
    gameWith(Promise.resolve(undefined))
    expect(center().choosing).toBe(false)
    await flush()
    expect(center().choosing).toBe(true)
    expect(bar().pickerOpen).toBe(false)
  })

  test('starting without choosing plays with the airplane, saving nothing, and the list is offered again after reset', async () => {
    const game = gameWith(Promise.resolve(undefined))
    await flush()
    game.start()
    expect(center().mode).toBe('hidden')
    expect(fighterNode().dataset.emoji).toBe('✈️')
    expect(await loadFighter()).toBeUndefined()
    game.reset()
    expect(center().choosing).toBe(true)
  })

  test('choosing on the start screen marks it, keeps the list, is used when starting and is saved', async () => {
    const game = gameWith(Promise.resolve(undefined))
    await flush()
    pickOnStart('rocket')
    expect(center().choosing).toBe(true)
    expect(center().pickerButtons.filter((button) => button.getAttribute('aria-pressed') === 'true').map((button) => button.dataset.fighter)).toEqual(['rocket'])
    expect(bar().fighterButton.textContent).toBe('🚀')
    game.start()
    expect(fighterNode().dataset.emoji).toBe('🚀')
    await flush()
    expect(await loadFighter()).toBe('rocket')
    game.reset()
    expect(center().choosing).toBe(false)
  })

  test('a saved fighter is used, and the list stays closed', async () => {
    const game = gameWith(Promise.resolve('dragon'))
    await flush()
    expect(bar().pickerOpen).toBe(false)
    expect(center().choosing).toBe(false)
    expect(bar().fighterButton.textContent).toBe('🐉')
    expect(game.fighterId).toBe('dragon')
    game.start()
    expect(fighterNode().dataset.emoji).toBe('🐉')
  })

  test('the fighter button opens and closes the list without changing the fighter', () => {
    const game = gameWith(Promise.resolve('fish'))
    bar().fighterButton.click()
    expect(bar().pickerOpen).toBe(true)
    bar().fighterButton.click()
    expect(bar().pickerOpen).toBe(false)
    expect(game.fighterId).toBe('airplane')
  })

  test('choosing while playing changes the fighter at once and does not change the game', () => {
    const game = gameWith(Promise.resolve('airplane'), 300)
    game.start()
    key('keydown', 'KeyZ')
    advance(500)
    key('keyup', 'KeyZ')
    const before = game.state
    bar().fighterButton.click()
    pick('ufo')
    expect(fighterNode().dataset.emoji).toBe('🛸')
    expect(game.state).toEqual(before)
  })

  test.each(['idle', 'gameover'] as const)('choosing while %s does not change the game', (phase) => {
    const game = gameWith(Promise.resolve('airplane'), 300)
    if (phase === 'gameover') {
      game.start()
      layout['shot-enemy'] = layout.fighter!
      advance(5000)
    }
    expect(game.state.phase).toBe(phase)
    const before = game.state
    pick('eagle')
    expect(game.state).toEqual(before)
    expect(game.fighterId).toBe('eagle')
  })

  test('choosing before the saved fighter arrives wins over it', async () => {
    const { promise, resolve } = Promise.withResolvers<FighterId | undefined>()
    const game = gameWith(promise)
    pick('helicopter')
    resolve('dragon')
    await flush()
    expect(game.fighterId).toBe('helicopter')
    expect(bar().fighterButton.textContent).toBe('🚁')
  })

  test('a saved fighter that arrives after End is ignored', async () => {
    const { promise, resolve } = Promise.withResolvers<FighterId | undefined>()
    const game = gameWith(promise)
    game.end()
    resolve(undefined)
    await flush()
    expect(center().choosing).toBe(false)
  })
})
