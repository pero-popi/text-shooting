import { describe, expect, test, vi } from 'vitest'
import { Game } from './game'
import {
  advance,
  barText,
  centerText,
  createGame,
  FAR_AWAY,
  key,
  layout,
  measure,
  randomCalls,
  resetRandomCalls,
  settings,
  setupGameTests,
  sound,
  useGame
} from './game-test-helpers'

setupGameTests()

describe('starting', () => {
  test('a game starts with score 0, life 10 and 3 bombs, and plays the start sound', () => {
    const game = createGame()
    expect(game.start()).toBe(true)
    expect(game.state).toMatchObject({ phase: 'playing', score: 0, life: 10, bombs: 3, shotLevel: 1 })
    expect(barText('.score span')).toBe('0')
    expect(barText('.count')).toBe('10/10')
    expect(barText('.bombs')).toBe('💥💥💥')
    expect(document.querySelectorAll('ts-char')).toHaveLength(20)
    expect(document.querySelector('ts-fighter')).not.toBeNull()
    expect(sound.played).toEqual(['start'])
  })

  test('the game is launched waiting, with the start screen in the middle and the focus on Start game', () => {
    const game = createGame()
    expect(game.state.phase).toBe('idle')
    expect(document.querySelectorAll('ts-center')).toHaveLength(1)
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
    expect(document.querySelectorAll('ts-fighter')).toHaveLength(1)
  })

  test('the first destroyed enemy gives a score of 1', () => {
    const game = createGame(1)
    game.start()
    key('keydown', 'KeyZ')
    expect(game.state.score).toBe(1)
    expect(barText('.score span')).toBe('1')
    // Like v1.0.0, the shots move (and hit) before the shot sound plays
    expect(sound.played).toEqual(['start', 'destroy', 'shot'])
  })
})

describe('resetting', () => {
  test('reset puts the text back and keeps the control bar', () => {
    const game = createGame(3)
    game.start()
    expect(game.reset()).toBe(true)
    expect(game.state.phase).toBe('idle')
    expect(document.querySelector('p')!.outerHTML).toBe('<p>あああ</p>')
    expect(document.querySelectorAll('ts-bar')).toHaveLength(1)
    expect(game.center.mode).toBe('start')
    expect(game.center.root.activeElement).toBe(game.center.startButton)
    expect(game.bar.resetButton.disabled).toBe(true)
    expect(document.querySelector('ts-fighter')).toBeNull()
    expect(document.body.classList.contains('ts-playing')).toBe(false)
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
    layout['ts-enemy-shot'] = layout['ts-fighter']!
    const game = createGame()
    game.start()
    expect(document.querySelectorAll('ts-char.is-fire')).toHaveLength(1)
    game.reset()
    advance(2000)
    expect(document.querySelectorAll('ts-enemy-shot')).toHaveLength(0)
    expect(sound.played).not.toContain('hit')
  })

  test('an item on screen does nothing after reset and a new start', () => {
    const game = createGame(300)
    game.start()
    // Fire until 200 enemies are destroyed and an item appears
    key('keydown', 'KeyZ')
    advance(7000)
    key('keyup', 'KeyZ')
    expect(document.querySelectorAll('ts-item')).toHaveLength(1)

    game.reset()
    game.start()
    // The item would now touch the fighter
    layout['ts-item'] = layout['ts-fighter']!
    advance(2000)

    expect(document.querySelectorAll('ts-item')).toHaveLength(0)
    expect(game.state).toMatchObject({ bombs: 3, life: 10, shotLevel: 1 })
    expect(sound.played.filter((name) => name === 'item')).toHaveLength(0)
  })

  test('starting right after a reset attacks once every 300ms, not twice', () => {
    const game = createGame()
    game.start()
    advance(100)
    game.reset()
    game.start()
    resetRandomCalls()
    advance(3000)
    // About 3000 / 300 = 10 attacks; a doubled chain would make about 20
    expect(randomCalls).toBeGreaterThanOrEqual(9)
    expect(randomCalls).toBeLessThanOrEqual(11)
  })
})

describe('game over', () => {
  test('losing the last life shows the game over panel with the score', () => {
    const game = createGame(300)
    game.start()
    key('keydown', 'KeyZ')
    key('keyup', 'KeyZ')
    layout['ts-enemy-shot'] = layout['ts-fighter']!
    advance(5000)
    expect(game.state.phase).toBe('gameover')
    expect(game.state.life).toBe(0)
    expect(game.center.mode).toBe('gameover')
    expect(centerText('.over-title')).toBe('GAME OVER')
    expect(centerText('.score')).toBe('3')
    expect(game.center.root.activeElement).toBe(game.center.againButton)
    expect(document.querySelectorAll('ts-bar')).toHaveLength(1)
    expect(barText('.count')).toBe('0/10')
    expect(barText('.hint')).toBe('もう一度遊ぶには［リセット］を押します。')
    expect(game.bar.resetButton.disabled).toBe(false)
    expect(document.querySelector('ts-fighter')!.classList.contains('is-hide')).toBe(true)
    expect(sound.played).toContain('gameOver')
  })

  test('Play again resets the game and goes back to the start screen', () => {
    const game = createGame(3)
    game.start()
    layout['ts-enemy-shot'] = layout['ts-fighter']!
    advance(5000)
    expect(game.state.phase).toBe('gameover')
    game.center.againButton.click()
    expect(game.state.phase).toBe('idle')
    expect(game.center.mode).toBe('start')
    expect(document.querySelector('p')!.outerHTML).toBe('<p>あああ</p>')
    expect(document.querySelector('ts-fighter')).toBeNull()
  })

  test('after game over, new attacks stop and keys do nothing', () => {
    const game = createGame()
    game.start()
    layout['ts-enemy-shot'] = layout['ts-fighter']!
    advance(5000)
    expect(game.state.phase).toBe('gameover')
    resetRandomCalls()
    advance(3000)
    expect(randomCalls).toBe(0)
    key('keydown', 'KeyX')
    expect(game.state.bombs).toBe(3)
  })

  test('starting is ignored after game over until reset', () => {
    const game = createGame()
    game.start()
    layout['ts-enemy-shot'] = layout['ts-fighter']!
    advance(5000)
    expect(game.start()).toBe(false)
    game.reset()
    expect(game.center.mode).toBe('start')
    layout['ts-enemy-shot'] = FAR_AWAY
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
      layout['ts-enemy-shot'] = layout['ts-fighter']!
      advance(5000)
      expect(game.state.phase).toBe('gameover')
    }
    game.dispose()
    expect(game.activeTasks).toBe(0)
    expect(vi.getTimerCount()).toBe(0)
    expect(document.querySelectorAll('ts-bar, ts-center, ts-fighter, ts-fighter-shot, ts-enemy-shot, ts-item, ts-wrap, ts-char')).toHaveLength(0)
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
    const game = useGame(new Game({ settings, measure, sound, onStart }))
    game.start()
    game.start()
    expect(onStart).toHaveBeenCalledTimes(1)
  })
})

describe('the End button', () => {
  test.each(['idle', 'playing', 'gameover'] as const)('cleans up everything when pressed while %s', (phase) => {
    const onEnd = vi.fn()
    document.body.innerHTML = `<p>${'あ'.repeat(300)}</p>`
    const game = useGame(new Game({ settings, measure, sound, random: () => 0.5, onEnd }))
    if (phase !== 'idle') {
      game.start()
      key('keydown', 'KeyZ')
      advance(200)
    }
    if (phase === 'gameover') {
      layout['ts-enemy-shot'] = layout['ts-fighter']!
      advance(5000)
      expect(game.state.phase).toBe('gameover')
    }
    game.bar.endButton.click()
    expect(onEnd).toHaveBeenCalledTimes(1)
    expect(game.activeTasks).toBe(0)
    expect(vi.getTimerCount()).toBe(0)
    expect(document.querySelectorAll('ts-bar, ts-center, ts-fighter, ts-fighter-shot, ts-enemy-shot, ts-item, ts-wrap, ts-char')).toHaveLength(0)
    expect(document.querySelector('p')!.textContent).toBe('あ'.repeat(300))
    expect(document.body.className).toBe('')
  })
})
