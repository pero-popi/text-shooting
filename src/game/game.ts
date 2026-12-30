import { CenterScreen } from './ui/center-screen'
import { ControlBar } from './ui/control-bar'
import { EnemyAttack } from './actors/enemy-attack'
import { EnemyShot } from './actors/enemy-shot'
import { Fighter } from './actors/fighter'
import { FighterShot, SHOT_PATTERNS, ShotMetrics } from './actors/fighter-shot'
import { Item } from './actors/item'
import { GameLoop } from './core/loop'
import { Scheduler } from './core/scheduler'
import { fighterSkin, type FighterId } from './actors/fighter-skins'
import { Preferences } from './preferences'
import type { SettingsStore } from './settings'
import { Sound } from './sound'
import { Stage, type Measure } from './page/stage'
import { TargetSnapshot } from './page/target-snapshot'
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
} from './core/state'
import { BODY_CLASSES } from './ui/tags'

/**
 * How long the bomb effect is shown, in milliseconds
 */
const BOMB_EFFECT = 500

/**
 * Options. Everything except settings, onStart and onEnd is for tests.
 */
export type GameOptions = {
  /** Where the player's settings are read from and saved to */
  settings: SettingsStore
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
 */
export class Game {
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
   * Start screen and game over panel in the middle of the screen
   */
  #center = new CenterScreen()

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
   * Where the targets are, shared by the fighter's shots until the page
   * scrolls, resizes or the targets are updated. Undefined when it must be
   * measured again at the next shot.
   */
  #snapshot: TargetSnapshot | undefined

  /**
   * Number of snapshots taken (for tests)
   */
  #snapshots = 0

  /**
   * Measurements shared by every fighter shot of the current game. CSS gives
   * every shot glyph the same box, so changing the fighter needs no new one.
   */
  #shotMetrics = new ShotMetrics()

  /**
   * Enemy attacks of the current game
   */
  #attack: EnemyAttack | undefined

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
   * The player's fighter and sound setting
   */
  #preferences: Preferences

  /**
   * @param options Options
   */
  constructor (options: GameOptions) {
    this.#stage = new Stage(options.root, options.measure)
    this.#sound = options.sound ?? new Sound()
    this.#random = options.random ?? Math.random
    this.#onStart = options.onStart ?? (() => {})
    this.#onEnd = options.onEnd ?? (() => {})
    this.#bar.render(this.#state)
    this.#bar.create()
    this.#center.create()
    this.#center.showStart(false)
    this.page.addEventListener(document, 'mousemove', (event) => {
      this.#mouse = { x: event.clientX, y: event.clientY }
    })
    this.page.addEventListener(this.#center.startButton, 'click', () => this.start())
    this.page.addEventListener(this.#center.againButton, 'click', () => this.reset())
    this.page.addEventListener(this.#bar.resetButton, 'click', () => this.reset())
    this.page.addEventListener(this.#bar.endButton, 'click', () => this.end())
    this.page.addEventListener(this.#bar.soundButton, 'click', () => this.toggleSound())
    this.page.addEventListener(this.#bar.fighterButton, 'click', () => {
      if (this.#bar.pickerOpen) {
        this.#bar.closePicker()
      } else {
        this.#bar.openPicker()
      }
    })
    for (const button of [...this.#bar.pickerButtons, ...this.#center.pickerButtons]) {
      this.page.addEventListener(button, 'click', () => this.chooseFighter(button.dataset.fighter as FighterId))
    }
    this.#preferences = new Preferences(options.settings, {
      fighter: (id) => {
        this.#renderFighter()
        this.#fighter?.setSkin(fighterSkin(id))
      },
      sound: (enabled) => {
        this.#sound.setEnabled(enabled)
        this.#bar.renderSound(enabled)
      },
      neverChosen: () => {
        // Offer the list on the start screen until the player picks one
        if (this.#center.mode === 'start') {
          this.#center.setChoosing(true)
        }
      }
    })
    this.#renderFighter()
    this.#bar.renderSound(this.#sound.enabled)
    this.#preferences.load()
  }

  /**
   * The fighter's emoji
   */
  get fighterId (): FighterId {
    return this.#preferences.fighterId
  }

  /**
   * Change the fighter's emoji, also while playing, show it on the bar and
   * remember it. The game itself is not affected.
   * @param id Chosen fighter
   */
  chooseFighter (id: FighterId): void {
    this.#preferences.chooseFighter(id)
    // The start screen keeps its list until the game starts, so the player
    // can still change their mind; the bar's list closes
    this.#bar.closePicker()
  }

  /**
   * Show the fighter's emoji on the bar and in both lists
   */
  #renderFighter (): void {
    this.#bar.renderFighter(this.#preferences.fighterId)
    this.#center.renderFighter(this.#preferences.fighterId)
  }

  /**
   * Turn sound effects on or off, show it on the bar and remember it.
   * The game itself is not affected.
   */
  toggleSound (): void {
    const enabled = !this.#sound.enabled
    this.#sound.setEnabled(enabled)
    this.#bar.renderSound(enabled)
    this.#preferences.soundChosen(enabled)
  }

  /**
   * Control bar
   */
  get bar (): ControlBar {
    return this.#bar
  }

  /**
   * Start screen and game over panel
   */
  get center (): CenterScreen {
    return this.#center
  }

  /**
   * Current state
   */
  get state (): GameState {
    return this.#state
  }

  /**
   * Number of times the targets' positions were measured for shots
   */
  get snapshotsTaken (): number {
    return this.#snapshots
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
    this.#bar.closePicker()
    this.#center.hide()
    this.#stage.create()
    this.#stage.setTarget()
    this.#snapshot = undefined
    // Characters move when the page or any part of it scrolls, or when the
    // window is resized: measure them again at the next shot
    this.#session.addEventListener(document, 'scroll', () => {
      this.#snapshot = undefined
    }, { capture: true, passive: true })
    this.#session.addEventListener(window, 'resize', () => {
      this.#snapshot = undefined
    })
    this.#bar.render(this.#state)
    const fighter = new Fighter(this.#sound, {
      fire: () => this.#fire(),
      bomb: () => this.#bomb()
    }, this.#mouse.x, this.#mouse.y, fighterSkin(this.#preferences.fighterId))
    this.#fighter = fighter
    fighter.start()
    this.#loop.add(fighter)
    this.#loop.start()
    this.#attack = new EnemyAttack({
      interval: RULES.attackInterval,
      targets: () => this.#stage.targets(),
      viewportHeight: () => this.#stage.viewportHeight(),
      random: this.#random,
      fire: (enemy) => {
        this.#loop.add(new EnemyShot(enemy, () => fighter.rect, () => this.#hit()))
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
    this.#center.showStart(this.#preferences.offerFighters)
    return true
  }

  /**
   * Update which characters can attack (after scrolling)
   */
  refreshTargets (): void {
    if (this.#state.phase !== 'idle') {
      this.#stage.setTarget()
      this.#snapshot = undefined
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
    this.#preferences.close()
    this.#stopSession()
    this.page.clear()
    this.#sound.dispose()
    this.#bar.remove()
    this.#center.remove()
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
    this.#center.hide()
    this.#snapshot = undefined
    document.body.classList.remove(BODY_CLASSES.playing, BODY_CLASSES.bombing)
  }

  /**
   * Fire one round of fighter shots
   */
  #fire (): void {
    const fighter = this.#fighter
    if (!fighter) {
      return
    }
    const targets = this.#snapshot ?? this.#takeSnapshot()
    const directions = SHOT_PATTERNS[this.#state.shotLevel] ?? []
    // Like v1.0.0, every shot of a round is created before any of them moves
    // The shot is chosen when it is fired, so shots already flying keep theirs
    const look = fighterSkin(this.#preferences.fighterId)
    const shots = directions.map((direction) => new FighterShot(fighter, look, direction, targets, this.#shotMetrics, (enemy) => this.#destroy(enemy)))
    shots.forEach((shot) => this.#loop.add(shot))
  }

  /**
   * Measure where the targets are now
   * @returns Snapshot
   */
  #takeSnapshot (): TargetSnapshot {
    this.#snapshots++
    this.#snapshot = new TargetSnapshot(this.#stage.targets())
    return this.#snapshot
  }

  /**
   * A fighter shot hit an enemy
   * @param enemy Character that was hit
   */
  #destroy (enemy: HTMLElement): void {
    this.#stage.destroy(enemy)
    const { state, spawnItem } = destroyEnemy(this.#state)
    this.#state = state
    this.#bar.render(state)
    const fighter = this.#fighter
    if (spawnItem && fighter) {
      this.#loop.add(new Item(chooseItem(this.#random()), () => fighter.rect, (kind) => {
        this.#sound.play('item')
        this.#state = pickItem(this.#state, kind)
        this.#bar.render(this.#state)
      }))
    }
    this.#sound.play('destroy')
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
    this.#sound.play('hit')
  }

  /**
   * Life reached 0
   */
  #gameOver (): void {
    this.#fighter?.stop()
    this.#attack?.stop()
    this.#bar.render(this.#state)
    this.#center.showGameOver(this.#state.score)
    this.#sound.play('gameOver')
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
    document.body.classList.add(BODY_CLASSES.bombing)
    for (const actor of this.#loop.actors) {
      if (actor instanceof EnemyShot) {
        actor.hide()
      }
    }
    this.#stage.targets().forEach((node) => this.#stage.destroy(node))
    this.#sound.play('bomb')
    this.#session.setTimeout(() => {
      document.body.classList.remove(BODY_CLASSES.bombing)
    }, BOMB_EFFECT)
  }
}
