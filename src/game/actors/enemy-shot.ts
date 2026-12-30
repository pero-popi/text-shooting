import type { Actor, Frame } from '../core/loop'
import { circleIntersects, type Rect } from '../core/rect'
import { RULES } from '../core/state'
import { STATE_CLASSES, TAGS } from '../ui/tags'

/**
 * Smallest font size of a shot in px (the size every shot had before
 * shots followed the enemy's font size). style.css draws the dot from it.
 */
const MIN_FONT_SIZE = 20

/**
 * A shot fired by an enemy character: a dot that hits where it is drawn.
 * It is sized by the character's font (at least MIN_FONT_SIZE), starts with
 * its centre on the character's centre, and flies straight towards where the fighter was when it was
 * fired. Its position is read once when it is fired and then kept here, so
 * it never reads the page's layout while it moves.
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
   * Where the box sits relative to the style position (0 in Chrome; kept so
   * the box is right whatever the page does to it)
   */
  #dx: number
  #dy: number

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
    document.body.appendChild(this.#node)
    const rect = enemy.getBoundingClientRect()
    // An enemy that is no longer on the page has a zero rect
    this.#placed = rect.width !== 0 || rect.height !== 0
    const fontSize = parseFloat(getComputedStyle(enemy).fontSize)
    this.#node.style.fontSize = Math.max(MIN_FONT_SIZE, Number.isFinite(fontSize) ? fontSize : 0) + 'px'
    this.#node.style.top = rect.top + 'px'
    this.#node.style.left = rect.left + 'px'
    this.#node.classList.add(STATE_CLASSES.active)
    const nodeRect = this.#node.getBoundingClientRect()
    this.#dx = nodeRect.left - rect.left
    this.#dy = nodeRect.top - rect.top
    this.#width = nodeRect.width
    this.#height = nodeRect.height
    this.#top = rect.top + (rect.height / 2) - (this.#height / 2)
    this.#left = rect.left + (rect.width / 2) - (this.#width / 2)
    this.#write()
    const fighterRect = fighter()
    this.#angle = Math.atan2((fighterRect.top - this.#top), (fighterRect.left - this.#left))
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
    this.#top += Math.sin(this.#angle) * RULES.enemyShotSpeed * frame.step
    this.#left += Math.cos(this.#angle) * RULES.enemyShotSpeed * frame.step
    this.#write()
    return !this.#hitTest(frame)
  }

  /**
   * Put the element where its box should be
   */
  #write (): void {
    this.#node.style.top = this.#top - this.#dy + 'px'
    this.#node.style.left = this.#left - this.#dx + 'px'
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
    if (circleIntersects(shot, this.#fighter())) {
      this.#onHitFighter()
      return true
    }
    return false
  }
}
