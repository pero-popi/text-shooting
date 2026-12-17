import type { Actor } from './loop'
import { intersects, rectOf } from './rect'

/**
 * Movement speed in pixels per frame
 */
const SPEED = 5

/**
 * A shot fired by an enemy character. It flies straight towards where the
 * fighter was when it was fired.
 * @public
 */
class EnemyShot implements Actor {
  /**
   * Element
   */
  #node: HTMLElement

  /**
   * Fighter element
   */
  #fighter: HTMLElement

  /**
   * Direction of travel in radians
   */
  #angle: number

  /**
   * Whether the shot could be placed on screen
   */
  #placed: boolean

  /**
   * Called when the shot hits the fighter
   */
  #onHitFighter: () => void

  /**
   * @constructor
   * @param enemy Enemy character that fires the shot
   * @param fighter Fighter element
   * @param onHitFighter Called when the shot hits the fighter
   */
  constructor (enemy: HTMLElement, fighter: HTMLElement, onHitFighter: () => void) {
    this.#fighter = fighter
    this.#onHitFighter = onHitFighter
    this.#node = document.createElement('shot-enemy')
    this.#node.innerHTML = '●'
    document.body.appendChild(this.#node)
    const rect = enemy.getBoundingClientRect()
    this.#node.style.top = rect.top + (rect.height / 2) - (rect.height / 2) - 2 + 'px'
    this.#node.style.left = rect.left + (rect.width / 2) - (rect.width / 2) - 2 + 'px'
    this.#node.classList.add('is-active')
    const fighterRect = fighter.getBoundingClientRect()
    const nodeRect = this.#node.getBoundingClientRect()
    this.#angle = Math.atan2((fighterRect.top - nodeRect.top), (fighterRect.left - nodeRect.left))
    // An enemy that is no longer on the page has a zero rect, which puts the shot at (-2, -2)
    this.#placed = nodeRect.top !== -2 && nodeRect.left !== -2
  }

  /**
   * Hide the shot (used by bombs). It is removed on the next frame.
   */
  hide (): void {
    this.#node.classList.add('is-hide')
  }

  /**
   * Move one frame
   * @returns False when the shot is hidden, left the screen or hit the fighter
   */
  update (): boolean {
    if (!this.#placed || this.#node.classList.contains('is-hide')) {
      return false
    }
    const rect = this.#node.getBoundingClientRect()
    this.#node.style.top = rect.top + (Math.sin(this.#angle) * SPEED) + 'px'
    this.#node.style.left = rect.left + (Math.cos(this.#angle) * SPEED) + 'px'
    return !this.#hitTest()
  }

  /**
   * Remove the element
   */
  remove (): void {
    this.#node.remove()
  }

  /**
   * Hit test
   * @returns True if the shot is finished
   */
  #hitTest (): boolean {
    const shot = rectOf(this.#node)
    if (shot.top < 0 || shot.top > window.innerHeight || shot.left < 0 || shot.left > window.innerWidth) {
      return true
    }
    if (intersects(shot, rectOf(this.#fighter))) {
      this.#onHitFighter()
      return true
    }
    return false
  }
}

export default EnemyShot
