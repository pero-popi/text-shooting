import type { Actor } from './loop'
import { intersects, rectOf, type Rect } from './rect'

/**
 * Directions a fighter shot can fly in
 * 1: up, 2: down, 3: left, 4: right,
 * 5: up-left, 6: up-right, 7: down-left, 8: down-right
 */
export type ShotDirection = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8

/**
 * Directions fired at each shot level
 */
export const SHOT_PATTERNS: Record<number, readonly ShotDirection[]> = {
  0: [1],
  1: [1, 5, 6],
  2: [1, 2, 5, 6, 7, 8]
}

/**
 * A target and where it was when the shot was fired
 */
type TargetRect = Rect & { node: HTMLElement }

/**
 * Movement speed in pixels per frame
 */
const SPEED = 5

/**
 * A shot fired by the fighter. It is checked against the targets'
 * positions at the moment it was fired.
 * @public
 */
class FighterShot implements Actor {
  /**
   * Element
   */
  #node: HTMLElement

  /**
   * Direction
   */
  #direction: ShotDirection

  /**
   * Targets and where they were when the shot was fired
   */
  #targets: TargetRect[]

  /**
   * Distance travelled
   */
  #position = 0

  /**
   * Called when the shot destroys an enemy
   */
  #onDestroy: (enemy: HTMLElement) => void

  /**
   * @constructor
   * @param fighter Fighter element the shot is fired from
   * @param direction Direction
   * @param targets Current targets
   * @param onDestroy Called when the shot destroys an enemy
   */
  constructor (fighter: HTMLElement, direction: ShotDirection, targets: HTMLElement[], onDestroy: (enemy: HTMLElement) => void) {
    this.#direction = direction
    this.#onDestroy = onDestroy
    this.#node = document.createElement('shot-fighter')
    this.#node.innerHTML = '●'
    document.body.appendChild(this.#node)
    this.#targets = targets.map((node) => ({ node, ...rectOf(node) }))
    this.#node.style.top = parseInt(fighter.style.top) + (fighter.clientHeight / 2) - (this.#node.clientHeight / 2) - 6 + 'px'
    this.#node.style.left = parseInt(fighter.style.left) + (fighter.clientWidth / 2) - (this.#node.clientWidth / 2) - 6 + 'px'
    this.#node.classList.add('is-active')
  }

  /**
   * Move one frame
   * @returns False when the shot left the screen or hit an enemy
   */
  update (): boolean {
    this.#position += SPEED
    this.#node.style.transform = this.#transform()
    return !this.#hitTest()
  }

  /**
   * Remove the element
   */
  remove (): void {
    this.#node.remove()
  }

  /**
   * CSS transform for the current position
   * @returns Transform
   */
  #transform (): string {
    const p = this.#position
    const q = p / 4
    switch (this.#direction) {
      case 1: return `translateY(-${p}px)`
      case 2: return `translateY(${p}px)`
      case 3: return `translateX(-${p}px)`
      case 4: return `translateX(${p}px)`
      case 5: return `translateY(-${p}px) translateX(-${q}px)`
      case 6: return `translateY(-${p}px) translateX(${q}px)`
      case 7: return `translateY(${p}px) translateX(-${q}px)`
      case 8: return `translateY(${p}px) translateX(${q}px)`
    }
  }

  /**
   * Whether the shot has left the screen in its direction of travel
   * @param shot Rect of the shot
   * @returns True if it has left the screen
   */
  #isOffScreen (shot: Rect): boolean {
    switch (this.#direction) {
      case 1:
      case 5:
      case 6:
        return shot.top < 0
      case 2:
      case 7:
      case 8:
        return shot.top > window.innerHeight
      case 3:
        return shot.left < 0
      case 4:
        return shot.left > window.innerWidth
    }
  }

  /**
   * Hit test
   * @returns True if the shot is finished
   */
  #hitTest (): boolean {
    const shot = rectOf(this.#node)
    if (this.#isOffScreen(shot)) {
      return true
    }
    for (const enemy of this.#targets) {
      if (enemy.node.classList.contains('is-hide')) {
        continue
      }
      if (intersects(shot, enemy)) {
        enemy.node.classList.add('is-hide')
        enemy.node.dataset.target = 'false'
        this.#onDestroy(enemy.node)
        return true
      }
    }
    return false
  }
}

export default FighterShot
