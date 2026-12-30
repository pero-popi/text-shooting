import { Scheduler } from '../core/scheduler'
import { RULES } from '../core/state'
import { STATE_CLASSES } from '../ui/tags'

/**
 * How long a character is marked as warning, in milliseconds. At least as long
 * as the ts-fire-flash animation in style.css, and shorter than
 * RULES.attackInterval: the mark must be gone before the same character can
 * be chosen again, or its flash would not start again.
 */
const WARNING_EFFECT = 200

/**
 * How the enemies attack
 */
export type EnemyAttackOptions = {
  /** Time between attacks, in milliseconds */
  interval: number
  /** Characters that can attack now */
  targets: () => HTMLElement[]
  /** Random number in [0, 1) */
  random: () => number
  /** Fire a shot from the character */
  fire: (enemy: HTMLElement) => void
  /** Height of the viewport: only characters inside it attack */
  viewportHeight: () => number
}

/**
 * Makes a random target character attack at a fixed interval.
 * The character shows a warning, then fires after RULES.attackWarning.
 */
export class EnemyAttack {
  /**
   * The chain of attacks
   */
  #chain = new Scheduler()

  /**
   * Shots that have been warned but not fired yet, and the ends of warnings
   */
  #pending = new Scheduler()

  /**
   * Options
   */
  #options: EnemyAttackOptions

  /**
   * Whether the enemies are attacking
   */
  #attacking = false

  /**
   * @param options How the enemies attack
   */
  constructor (options: EnemyAttackOptions) {
    this.#options = options
  }

  /**
   * Number of timers still active
   */
  get activeTasks (): number {
    return this.#chain.size + this.#pending.size
  }

  /**
   * Start attacking now
   */
  start (): void {
    this.stop()
    this.#attacking = true
    this.#attack()
  }

  /**
   * Stop new attacks. Shots that have been warned are still fired.
   */
  stop (): void {
    this.#attacking = false
    this.#chain.clear()
  }

  /**
   * Cancel shots that have been warned but not fired yet
   */
  cancelPending (): void {
    this.#pending.clear()
  }

  /**
   * Stop new attacks and cancel warned shots
   */
  dispose (): void {
    this.stop()
    this.cancelPending()
  }

  /**
   * Attack once and schedule the next attack
   */
  #attack (): void {
    if (!this.#attacking) {
      return
    }
    const list = this.#options.targets()
    if (list.length === 0) {
      this.#chain.setTimeout(() => this.#attack(), this.#options.interval)
      return
    }
    const index = Math.floor(this.#options.random() * list.length)
    // index is always within range because list is not empty
    const enemy = list[index]!
    if (enemy.classList.contains(STATE_CLASSES.hide)) {
      this.#attack()
      return
    }
    const rect = enemy.getBoundingClientRect()
    if (rect.top >= 0 && rect.bottom <= this.#options.viewportHeight()) {
      enemy.classList.add(STATE_CLASSES.fire)
      this.#pending.setTimeout(() => enemy.classList.remove(STATE_CLASSES.fire), WARNING_EFFECT)
      this.#pending.setTimeout(() => this.#options.fire(enemy), RULES.attackWarning)
    }
    this.#chain.setTimeout(() => this.#attack(), this.#options.interval)
  }
}
