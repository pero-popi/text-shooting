import ControlBar from './control-bar'
import EnemyAttack from './enemy-attack'
import EnemyShot from './enemy-shot'
import Fighter from './fighter'
import FighterShot, { SHOT_PATTERNS } from './fighter-shot'
import Item from './item'
import GameLoop from './loop'
import Scheduler from './scheduler'
import Sound from './sound'
import Stage, { type Measure } from './stage'
import {
  chooseItem,
  createInitialState,
  destroyEnemy,
  pickItem,
  resetGame,
  startGame,
  takeDamage,
  useBomb,
  type GameState
} from './state'

/**
 * Time between enemy attacks, in milliseconds
 */
const ATTACK_INTERVAL = 300

/**
 * How long the bomb effect is shown, in milliseconds
 */
const BOMB_EFFECT = 500

/**
 * Options. Everything except onStart and onEnd is for tests.
 */
export type GameOptions = {
  /** Called after a game starts */
  onStart?: () => void
  /** Called after the End button cleaned everything up */
  onEnd?: () => void
  root?: HTMLElement
  measure?: Measure
  sound?: Sound
  random?: () => number
}

/**
 * Runs the game: start, reset, game over and clean-up.
 * The parts never call each other; they report to Game through callbacks,
 * and Game updates the state, the HUD and the sounds.
 * @public
 */
class Game {
  /**
   * Listeners and timers for as long as the game is on the page
   * (start / reset keys, wheel, URL watch, mouse position)
   */
  readonly page = new Scheduler()

  /**
   * Timers and frames of the current game
   */
  #session = new Scheduler()

  /**
   * The game loop
   */
  #loop = new GameLoop(this.#session)

  /**
   * Game state
   */
  #state: GameState = createInitialState()

  /**
   * Control bar
   */
  #bar = new ControlBar()

  /**
   * Stage
   */
  #stage: Stage

  /**
   * Sound effects
   */
  #sound: Sound

  /**
   * Random number source
   */
  #random: () => number

  /**
   * Fighter of the current game
   */
  #fighter: Fighter | undefined

  /**
   * Enemy attacks of the current game
   */
  #attack: EnemyAttack | undefined

  /**
   * GAME OVER text
   */
  #gameOverText: HTMLElement | undefined

  /**
   * Called after a game starts
   */
  #onStart: () => void

  /**
   * Called after the End button cleaned everything up
   */
  #onEnd: () => void

  /**
   * Last known mouse position
   */
  #mouse = { x: 0, y: 0 }

  /**
   * @constructor
   * @param options Options
   */
  constructor (options: GameOptions = {}) {
    this.#stage = new Stage(options.root, options.measure)
    this.#sound = options.sound ?? new Sound()
    this.#random = options.random ?? Math.random
    this.#onStart = options.onStart ?? (() => {})
    this.#onEnd = options.onEnd ?? (() => {})
    this.#bar.render(this.#state)
    this.#bar.create()
    this.page.addEventListener(document, 'mousemove', (event) => {
      this.#mouse = { x: event.clientX, y: event.clientY }
    })
    this.page.addEventListener(this.#bar.startButton, 'click', () => this.start())
    this.page.addEventListener(this.#bar.resetButton, 'click', () => this.reset())
    this.page.addEventListener(this.#bar.endButton, 'click', () => this.end())
  }

  /**
   * Control bar
   */
  get bar (): ControlBar {
    return this.#bar
  }

  /**
   * Current state
   */
  get state (): GameState {
    return this.#state
  }

  /**
   * Number of timers, frames, listeners and moving things still active
   */
  get activeTasks (): number {
    return this.page.size + this.#session.size + this.#loop.size +
      (this.#fighter?.activeTasks ?? 0) + (this.#attack?.activeTasks ?? 0)
  }

  /**
   * Start a game. Ignored unless waiting to start.
   * @returns True if a game started
   */
  start (): boolean {
    const next = startGame(this.#state)
    if (next === this.#state) {
      return false
    }
    this.#state = next
    this.#stage.create()
    this.#stage.setTarget()
    this.#bar.render(this.#state)
    const fighter = new Fighter(this.#sound, {
      fire: () => this.#fire(),
      bomb: () => this.#bomb()
    }, this.#mouse.x, this.#mouse.y)
    this.#fighter = fighter
    fighter.start()
    this.#loop.add(fighter)
    this.#loop.start()
    this.#attack = new EnemyAttack({
      interval: ATTACK_INTERVAL,
      targets: () => this.#stage.targets(),
      random: this.#random,
      fire: (enemy) => {
        this.#loop.add(new EnemyShot(enemy, fighter.node, () => this.#hit()))
      }
    })
    this.#attack.start()
    this.#sound.play('start')
    this.#onStart()
    return true
  }

  /**
   * Reset to waiting. Stops everything the game was doing and puts the
   * page's text back. Ignored while waiting.
   * @returns True if the game was reset
   */
  reset (): boolean {
    const next = resetGame(this.#state)
    if (next === this.#state) {
      return false
    }
    this.#state = next
    this.#stopSession()
    this.#bar.render(this.#state)
    this.#stage.remove()
    return true
  }

  /**
   * Update which characters can attack (after scrolling)
   */
  refreshTargets (): void {
    if (this.#state.phase !== 'idle') {
      this.#stage.setTarget()
    }
  }

  /**
   * End the game from any phase: clean up everything, then tell onEnd
   */
  end (): void {
    this.dispose()
    this.#onEnd()
  }

  /**
   * Stop everything and remove everything the game added to the page
   */
  dispose (): void {
    this.#stopSession()
    this.page.clear()
    this.#sound.dispose()
    this.#bar.remove()
    this.#stage.remove()
    this.#state = createInitialState()
  }

  /**
   * Stop the current game's timers, frames, listeners and elements
   */
  #stopSession (): void {
    this.#attack?.dispose()
    this.#attack = undefined
    this.#fighter?.remove()
    this.#fighter = undefined
    this.#loop.clear()
    this.#session.clear()
    this.#gameOverText?.remove()
    this.#gameOverText = undefined
    document.body.classList.remove('is-active', 'is-bomber')
  }

  /**
   * Fire one round of fighter shots
   */
  #fire (): void {
    const fighter = this.#fighter
    if (!fighter) {
      return
    }
    const targets = this.#stage.targets()
    const directions = SHOT_PATTERNS[this.#state.shotLevel] ?? []
    // Like v1.0.0, every shot of a round is created before any of them moves
    const shots = directions.map((direction) => new FighterShot(fighter.node, direction, targets, () => this.#destroy()))
    shots.forEach((shot) => this.#loop.add(shot))
  }

  /**
   * A fighter shot destroyed an enemy
   */
  #destroy (): void {
    const { state, spawnItem } = destroyEnemy(this.#state)
    this.#state = state
    this.#bar.render(state)
    if (spawnItem && this.#fighter) {
      this.#loop.add(new Item(chooseItem(this.#random()), this.#fighter.node, (kind) => {
        this.#sound.play('item')
        this.#state = pickItem(this.#state, kind)
        this.#bar.render(this.#state)
      }))
    }
    this.#sound.play('damage1')
  }

  /**
   * An enemy shot hit the fighter
   */
  #hit (): void {
    if (this.#fighter?.damage()) {
      const { state, gameOver } = takeDamage(this.#state)
      this.#state = state
      this.#bar.render(state)
      if (gameOver) {
        this.#gameOver()
      }
    }
    this.#sound.play('damage2')
  }

  /**
   * Life reached 0
   */
  #gameOver (): void {
    this.#fighter?.stop()
    this.#attack?.stop()
    this.#bar.render(this.#state)
    this.#gameOverText = document.createElement('start-text')
    this.#gameOverText.innerHTML = `GAME OVER<br><span>SCORE ${this.#state.score.toLocaleString()}</span>`
    document.body.appendChild(this.#gameOverText)
    this.#sound.play('dead')
  }

  /**
   * Use a bomb: destroy the enemies on screen and the enemy shots
   * without adding to the score
   */
  #bomb (): void {
    const { state, used } = useBomb(this.#state)
    if (!used) {
      return
    }
    this.#state = state
    this.#bar.render(state)
    document.body.classList.add('is-bomber')
    document.querySelectorAll('shot-enemy').forEach((node) => {
      node.classList.add('is-hide')
    })
    this.#stage.targets().forEach((node) => {
      node.classList.add('is-hide')
      node.dataset.target = 'false'
    })
    this.#sound.play('bom')
    this.#session.setTimeout(() => {
      document.body.classList.remove('is-bomber')
    }, BOMB_EFFECT)
  }
}

export default Game
