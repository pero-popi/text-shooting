/**
 * Game rules: the numbers that decide how the game plays (life, bombs,
 * items, timing and speed). How long an effect shows on screen, such as the
 * bomb's flash, stays next to the code that draws it.
 */
export const RULES = {
  initialLife: 10,
  maxLife: 10,
  initialBombs: 3,
  initialShotLevel: 1,
  maxShotLevel: 2,
  enemiesPerItem: 200,
  scoreDisplayLimit: 99999999999,
  /** Time between enemy attacks, in milliseconds */
  attackInterval: 300,
  /** Time from an enemy's warning until its shot is fired, in milliseconds */
  attackWarning: 500,
  /** Time between the fighter's shots while Z is held, in milliseconds */
  shotInterval: 100,
  // Speeds are in pixels per 1/60 second (one frame at 60Hz), and are the same
  // on every screen: actors multiply them by Frame.step
  /** Speed of the fighter's shots */
  fighterShotSpeed: 5,
  /** Speed of the enemies' shots */
  enemyShotSpeed: 5,
  /** Speed of items in x and y */
  itemSpeedX: 2,
  itemSpeedY: 1
} as const

/**
 * Phase of a game
 * - idle: waiting to start (no game running)
 * - playing: a game is running
 * - gameover: life reached 0; a reset is needed before the next game
 */
export type Phase = 'idle' | 'playing' | 'gameover'

/**
 * Kinds of item, and how likely each one is to appear
 */
export type ItemKind = 'bomb' | 'life' | 'power'
export const ITEM_TABLE: readonly ItemKind[] = ['bomb', 'life', 'power', 'power', 'power', 'power']

/**
 * Everything the rules need to know about a game
 */
export type GameState = {
  readonly phase: Phase
  readonly score: number
  readonly life: number
  readonly bombs: number
  readonly shotLevel: number
  /** Enemies destroyed by shots since the last item appeared */
  readonly destroyedSinceItem: number
}

/**
 * State with every value at its starting point
 * @param phase Phase
 * @returns Game state
 */
function freshState (phase: Phase): GameState {
  return {
    phase,
    score: 0,
    life: RULES.initialLife,
    bombs: RULES.initialBombs,
    shotLevel: RULES.initialShotLevel,
    destroyedSinceItem: 0
  }
}

/**
 * State before any game has started
 * @returns Game state
 */
export function createInitialState (): GameState {
  return freshState('idle')
}

/**
 * Start a game. Only possible while idle.
 * @param state Current state
 * @returns New state, or the same state if a game cannot start now
 */
export function startGame (state: GameState): GameState {
  return state.phase === 'idle' ? freshState('playing') : state
}

/**
 * Reset to idle. Only possible while playing or after game over.
 * @param state Current state
 * @returns New state, or the same state if there is nothing to reset
 */
export function resetGame (state: GameState): GameState {
  return state.phase === 'idle' ? state : freshState('idle')
}

/**
 * An enemy was destroyed by a shot
 * @param state Current state
 * @returns New state, and whether an item should appear
 */
export function destroyEnemy (state: GameState): { state: GameState, spawnItem: boolean } {
  const destroyed = state.destroyedSinceItem + 1
  const spawnItem = destroyed >= RULES.enemiesPerItem
  return {
    state: {
      ...state,
      score: state.score + 1,
      destroyedSinceItem: spawnItem ? 0 : destroyed
    },
    spawnItem
  }
}

/**
 * The fighter was hit by an enemy shot
 * @param state Current state
 * @returns New state, and whether the game is now over
 */
export function takeDamage (state: GameState): { state: GameState, gameOver: boolean } {
  const life = state.life - 1
  const gameOver = life <= 0
  return {
    state: {
      ...state,
      life,
      shotLevel: state.shotLevel > 0 ? state.shotLevel - 1 : 0,
      phase: gameOver ? 'gameover' : state.phase
    },
    gameOver
  }
}

/**
 * Use a bomb. Bombs do not add to the score or to the item count.
 * @param state Current state
 * @returns New state, and whether a bomb was used
 */
export function useBomb (state: GameState): { state: GameState, used: boolean } {
  if (state.bombs <= 0) {
    return { state, used: false }
  }
  return { state: { ...state, bombs: state.bombs - 1 }, used: true }
}

/**
 * The fighter picked up an item
 * @param state Current state
 * @param kind Kind of item
 * @returns New state
 */
export function pickItem (state: GameState, kind: ItemKind): GameState {
  switch (kind) {
    case 'bomb':
      return { ...state, bombs: state.bombs + 1 }
    case 'life':
      return { ...state, life: Math.min(state.life + 1, RULES.maxLife) }
    case 'power':
      return { ...state, shotLevel: Math.min(state.shotLevel + 1, RULES.maxShotLevel) }
  }
}

/**
 * Pick the kind of a new item
 * @param random Random number in [0, 1)
 * @returns Kind of item
 */
export function chooseItem (random: number): ItemKind {
  return ITEM_TABLE[Math.floor(random * ITEM_TABLE.length)]!
}
