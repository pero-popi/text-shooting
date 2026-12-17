import type Fighter from './fighter'
import ShotEnemy from './shot-enemy'

/**
 * Enemy
 * @public
 */
class Enemy {
  /**
   * Boolean value of attack presence/absence
   */
  static attackState = true

  /**
   * Enemy list
   */
  #enemyList: HTMLElement[] = []

  /**
   * Fighter
   */
  #fighter: Fighter

  /**
   * Attack interval
   */
  #attackInterval: number

  /**
   * Boolean value indicating whether the event has started
   */
  #isStart = false

  /**
   * @constructor
   * @param fighter Fighter
   * @param attackInterval Attack interval
   */
  constructor (fighter: Fighter, attackInterval: number) {
    this.#fighter = fighter
    this.#attackInterval = attackInterval
    document.querySelectorAll<HTMLElement>('char').forEach((node) => {
      this.#enemyList.push(node)
    })
  }

  /**
   * Create
   */
  create (): void {
    this.#isStart = true
    this.#attack()
  }

  /**
   * Boolean value indicating whether the event has started
   * @returns True if the event is started
   */
  isStart (): boolean {
    return this.#isStart
  }

  /**
   * Remove
   */
  remove (): void {
    Enemy.attackState = false
    this.#enemyList.forEach((node) => {
      node.classList.remove('is-hide')
    })
    document.querySelectorAll('shot-enemy').forEach((node) => {
      node.classList.add('is-hide')
    })
  }

  /**
   * Start
   */
  start (): void {
    Enemy.attackState = true
    this.#attack()
  }

  /**
   * Attack
   */
  #attack (): void {
    if (!Enemy.attackState) {
      return
    }
    const list = document.querySelectorAll<HTMLElement>('char[data-target="true"]')
    if (list.length === 0) {
      setTimeout(() => {
        this.#attack()
      }, this.#attackInterval)
      return
    }
    const index = Math.floor(Math.random() * list.length)
    // index is always within range because list is not empty
    const enemy = list[index]!
    if (enemy.classList.contains('is-hide')) {
      this.#attack()
      return
    }
    const rect = enemy.getBoundingClientRect()
    if (rect.top >= 0 && rect.bottom <= window.innerHeight) {
      enemy.classList.add('is-fire')
      const shot = new ShotEnemy(enemy, this.#fighter)
      setTimeout(() => {
        shot.create()
      }, 500)
    }
    setTimeout(() => {
      this.#attack()
    }, this.#attackInterval)
  }
}

export default Enemy
