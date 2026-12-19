import type { Actor, Frame } from '../core/loop'
import { intersects, type Rect } from '../core/rect'
import { RULES } from '../core/state'
import { STATE_CLASSES, TAGS } from '../ui/tags'

/**
 * A shot fired by an enemy character. It flies straight towards where the
 * fighter was when it was fired. Its position is read once when it is
 * fired and then kept here, so it never reads the page's layout while it
 * moves.
 */
export class EnemyShot implements Actor {
  /**
   * Element
   */
  #node: HTMLElement

  /**
   * Where the fighter is now
   */
  #fighter: () => Rect

  /**
   * Direction of travel in radians
   */
  #angle: number

  /**
   * Whether the shot could be placed on screen
   */
  #placed: boolean

  /**
   * Position (top / left) and size of the shot's box
   */
  #top: number
  #left: number
  #width: number
  #height: number

  /**
   * Called when the shot hits the fighter
   */
  #onHitFighter: () => void

  /**
   * @param enemy Enemy character that fires the shot
   * @param fighter Where the fighter is now
   * @param onHitFighter Called when the shot hits the fighter
   */
  constructor (enemy: HTMLElement, fighter: () => Rect, onHitFighter: () => void) {
    this.#fighter = fighter
    this.#onHitFighter = onHitFighter
    this.#node = document.createElement(TAGS.enemyShot)
    this.#node.innerHTML = '●'
    document.body.appendChild(this.#node)
    const rect = enemy.getBoundingClientRect()
    this.#node.style.top = rect.top + (rect.height / 2) - (rect.height / 2) - 2 + 'px'
    this.#node.style.left = rect.left + (rect.width / 2) - (rect.width / 2) - 2 + 'px'
    this.#node.classList.add(STATE_CLASSES.active)
    const fighterRect = fighter()
    const nodeRect = this.#node.getBoundingClientRect()
    this.#angle = Math.atan2((fighterRect.top - nodeRect.top), (fighterRect.left - nodeRect.left))
    // An enemy that is no longer on the page has a zero rect, which puts the shot at (-2, -2)
    this.#placed = nodeRect.top !== -2 && nodeRect.left !== -2
    this.#top = nodeRect.top
    this.#left = nodeRect.left
    this.#width = nodeRect.width
    this.#height = nodeRect.height
  }

  /**
   * Hide the shot (used by bombs). It is removed on the next frame.
   */
  hide (): void {
    this.#node.classList.add(STATE_CLASSES.hide)
  }

  /**
   * Where the shot is now
   */
  get rect (): Rect {
    return { top: this.#top, left: this.#left, right: this.#left + this.#width, bottom: this.#top + this.#height }
  }

  /**
   * Move one frame
   * @param frame The current frame
   * @returns False when the shot is hidden, left the screen or hit the fighter
   */
  update (frame: Frame): boolean {
    if (!this.#placed || this.#node.classList.contains(STATE_CLASSES.hide)) {
      return false
    }
    this.#top += Math.sin(this.#angle) * RULES.enemyShotSpeed
    this.#left += Math.cos(this.#angle) * RULES.enemyShotSpeed
    this.#node.style.top = this.#top + 'px'
    this.#node.style.left = this.#left + 'px'
    return !this.#hitTest(frame)
  }

  /**
   * Remove the element
   */
  remove (): void {
    this.#node.remove()
  }

  /**
   * Hit test
   * @param frame The current frame
   * @returns True if the shot is finished
   */
  #hitTest (frame: Frame): boolean {
    const shot = this.rect
    if (shot.top < 0 || shot.top > frame.height || shot.left < 0 || shot.left > frame.width) {
      return true
    }
    if (intersects(shot, this.#fighter())) {
      this.#onHitFighter()
      return true
    }
    return false
  }
}
