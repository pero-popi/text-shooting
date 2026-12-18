import { beforeEach, describe, expect, test, vi } from 'vitest'
import type { FighterId } from './actors/fighter-skins'
import { Game } from './game'
import {
  advance,
  createGame,
  fakeSettings,
  game,
  key,
  layout,
  measure,
  RecordingSound,
  settings,
  setupGameTests,
  sound,
  useGame,
  useSettings,
  useSound
} from './game-test-helpers'

setupGameTests()

describe('turning sound on and off', () => {
  /**
   * Let resolved promises run
   */
  const flush = async () => {
    for (let i = 0; i < 5; i++) await Promise.resolve()
  }

  const soundButton = () => game!.bar.soundButton

  beforeEach(() => {
    useSound(new RecordingSound())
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
      layout['ts-enemy-shot'] = layout['ts-fighter']!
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
    useGame(new Game({ settings: fakeSettings({ soundEnabled: Promise.resolve(true) }), measure, sound }))
    expect(soundButton().textContent).toBe('音 OFF')
    await flush()
    expect(sound.enabled).toBe(true)
    expect(soundButton().textContent).toBe('音 ON')
  })

  test('pressing the button before the saved setting arrives wins over it', async () => {
    const { promise, resolve } = Promise.withResolvers<boolean>()
    document.body.innerHTML = '<p>ab</p>'
    useGame(new Game({ settings: fakeSettings({ soundEnabled: promise }), measure, sound }))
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
    const game = useGame(new Game({ settings: fakeSettings({ soundEnabled: promise }), measure, sound }))
    game.end()
    resolve(true)
    await flush()
    expect(sound.enabled).toBe(false)
  })

  test('the choice is saved for the next game', async () => {
    createGame()
    soundButton().click()
    expect(settings.savedSound).toBe(true)
    soundButton().click()
    expect(settings.savedSound).toBe(false)
  })
})

describe('choosing the fighter', () => {
  const flush = async () => {
    for (let i = 0; i < 5; i++) await Promise.resolve()
  }

  const bar = () => game!.bar
  const pick = (id: string) => bar().pickerButtons.find((button) => button.dataset.fighter === id)!.click()
  const fighterNode = () => document.querySelector<HTMLElement>('ts-fighter')!

  /**
   * A game whose saved fighter arrives from the given promise
   */
  function gameWith (fighter: Promise<FighterId | undefined>, chars = 20): Game {
    document.body.innerHTML = `<p>${'あ'.repeat(chars)}</p>`
    useSettings(fakeSettings({ fighter }))
    return useGame(new Game({ settings, measure, sound, random: () => 0.5 }))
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
    expect(settings.savedFighter).toBeUndefined()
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
    expect(settings.savedFighter).toBe('rocket')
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
      layout['ts-enemy-shot'] = layout['ts-fighter']!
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
