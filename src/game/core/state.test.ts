import { describe, expect, test } from 'vitest'
import {
  chooseItem,
  createInitialState,
  destroyEnemy,
  pickItem,
  resetGame,
  RULES,
  startGame,
  takeDamage,
  useBomb,
  type GameState
} from './state'

const playing = (overrides: Partial<GameState> = {}): GameState => ({ ...startGame(createInitialState()), ...overrides })

describe('starting and resetting', () => {
  test('a game starts with score 0, life 10, 3 bombs and shot level 1', () => {
    expect(startGame(createInitialState())).toEqual({
      phase: 'playing',
      score: 0,
      life: 10,
      bombs: 3,
      shotLevel: 1,
      destroyedSinceItem: 0
    })
  })

  test('the first game also starts from score 0', () => {
    expect(createInitialState().score).toBe(0)
    expect(startGame(createInitialState()).score).toBe(0)
  })

  test('starting is ignored while playing or after game over', () => {
    const state = playing({ score: 5 })
    expect(startGame(state)).toBe(state)
    const over = playing({ phase: 'gameover' })
    expect(startGame(over)).toBe(over)
  })

  test('reset returns to idle with fresh values', () => {
    expect(resetGame(playing({ score: 50, life: 3 }))).toEqual({ ...createInitialState() })
    expect(resetGame(playing({ phase: 'gameover', life: 0 })).phase).toBe('idle')
  })

  test('reset is ignored while idle', () => {
    const idle = createInitialState()
    expect(resetGame(idle)).toBe(idle)
  })

  test('a new game after game over and reset starts fresh', () => {
    const over = playing({ phase: 'gameover', score: 99, life: 0, bombs: 0, shotLevel: 0 })
    expect(startGame(resetGame(over))).toEqual(startGame(createInitialState()))
  })
})

describe('destroying enemies', () => {
  test('each destroyed enemy adds 1 to the score', () => {
    expect(destroyEnemy(playing()).state.score).toBe(1)
  })

  test('an item appears every 200 destroyed enemies', () => {
    let state = playing()
    const spawned: number[] = []
    for (let i = 1; i <= 400; i++) {
      const result = destroyEnemy(state)
      state = result.state
      if (result.spawnItem) spawned.push(i)
    }
    expect(spawned).toEqual([200, 400])
    expect(state.score).toBe(400)
    expect(state.destroyedSinceItem).toBe(0)
  })
})

describe('taking damage', () => {
  test('damage lowers life and shot level by 1', () => {
    const { state, gameOver } = takeDamage(playing({ life: 10, shotLevel: 2 }))
    expect(state.life).toBe(9)
    expect(state.shotLevel).toBe(1)
    expect(gameOver).toBe(false)
  })

  test('shot level does not go below 0', () => {
    expect(takeDamage(playing({ shotLevel: 0 })).state.shotLevel).toBe(0)
  })

  test('losing the last life ends the game and keeps the score', () => {
    const { state, gameOver } = takeDamage(playing({ life: 1, score: 1234 }))
    expect(gameOver).toBe(true)
    expect(state.phase).toBe('gameover')
    expect(state.life).toBe(0)
    expect(state.score).toBe(1234)
  })
})

describe('bombs', () => {
  test('using a bomb takes one away', () => {
    const { state, used } = useBomb(playing({ bombs: 3 }))
    expect(used).toBe(true)
    expect(state.bombs).toBe(2)
  })

  test('nothing happens without bombs', () => {
    const before = playing({ bombs: 0 })
    const { state, used } = useBomb(before)
    expect(used).toBe(false)
    expect(state).toBe(before)
  })

  test('bombs do not change the score or the item count', () => {
    const before = playing({ score: 7, destroyedSinceItem: 7 })
    const { state } = useBomb(before)
    expect(state.score).toBe(7)
    expect(state.destroyedSinceItem).toBe(7)
  })
})

describe('items', () => {
  test('life item adds 1 life up to 10', () => {
    expect(pickItem(playing({ life: 7 }), 'life').life).toBe(8)
    expect(pickItem(playing({ life: 10 }), 'life').life).toBe(RULES.maxLife)
  })

  test('bomb item adds 1 bomb without a limit', () => {
    expect(pickItem(playing({ bombs: 3 }), 'bomb').bombs).toBe(4)
    expect(pickItem(playing({ bombs: 99 }), 'bomb').bombs).toBe(100)
  })

  test('power item raises shot level up to 2', () => {
    expect(pickItem(playing({ shotLevel: 1 }), 'power').shotLevel).toBe(2)
    expect(pickItem(playing({ shotLevel: 2 }), 'power').shotLevel).toBe(RULES.maxShotLevel)
  })

  test('items appear as power 4/6, bomb 1/6, life 1/6', () => {
    const kinds = [0, 1, 2, 3, 4, 5].map((i) => chooseItem(i / 6))
    expect(kinds).toEqual(['bomb', 'life', 'power', 'power', 'power', 'power'])
    expect(chooseItem(0.9999)).toBe('power')
  })
})
