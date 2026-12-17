import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import Game from './game'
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
 * Sound that records what was played instead of playing it
 */
class RecordingSound extends Sound {
  played: SoundName[] = []

  override play (name: SoundName): void {
    this.played.push(name)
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

const key = (type: 'keydown' | 'keyup', code: string) => document.dispatchEvent(new KeyboardEvent(type, { code }))

beforeEach(() => {
  vi.useFakeTimers()
  sound = new RecordingSound()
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
    expect(document.querySelector('status')!.classList.contains('is-show')).toBe(true)
    expect(document.querySelectorAll('char')).toHaveLength(20)
    expect(document.querySelector('fighter')).not.toBeNull()
    expect(sound.played).toEqual(['start'])
  })

  test('the start button starts the game', () => {
    const game = createGame()
    document.querySelector<HTMLElement>('status start div')!.click()
    expect(game.state.phase).toBe('playing')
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
    expect(document.querySelector('point span')!.textContent).toBe('1')
    // Like v1.0.0, the shots move (and hit) before the shot sound plays
    expect(sound.played).toEqual(['start', 'damage1', 'shot'])
  })
})

describe('resetting', () => {
  test('reset puts the text back and hides the HUD', () => {
    const game = createGame(3)
    game.start()
    expect(game.reset()).toBe(true)
    expect(game.state.phase).toBe('idle')
    expect(document.querySelector('p')!.outerHTML).toBe('<p>あああ</p>')
    expect(document.querySelector('status')!.className).toBe('')
    expect(document.querySelector('fighter')).toBeNull()
    expect(document.body.classList.contains('is-active')).toBe(false)
  })

  test('the reset button resets the game', () => {
    const game = createGame()
    game.start()
    document.querySelector<HTMLElement>('status reset div')!.click()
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
    expect(document.querySelector('status')!.classList.contains('is-9')).toBe(true)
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
  test('losing the last life shows GAME OVER with the score', () => {
    const game = createGame(300)
    game.start()
    key('keydown', 'KeyZ')
    key('keyup', 'KeyZ')
    layout['shot-enemy'] = layout.fighter!
    advance(5000)
    expect(game.state.phase).toBe('gameover')
    expect(game.state.life).toBe(0)
    expect(document.querySelector('start-text')!.innerHTML).toBe('GAME OVER<br><span>SCORE 3</span>')
    expect(document.querySelector('status')!.className).toBe('')
    expect(document.querySelector('fighter')!.classList.contains('is-hide')).toBe(true)
    expect(sound.played).toContain('dead')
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
    expect(document.querySelector('start-text')).toBeNull()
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
    expect(document.querySelectorAll('status, fighter, shot-fighter, shot-enemy, item, start-text, wrap, char')).toHaveLength(0)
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
