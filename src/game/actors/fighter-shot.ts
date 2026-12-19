import type { Actor, Frame } from '../core/loop'
import type { Rect } from '../core/rect'
import type { TargetSnapshot } from '../page/target-snapshot'
import { RULES } from '../core/state'
import { STATE_CLASSES, TAGS } from '../ui/tags'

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
 * What a shot needs to know about the fighter that fires it
 */
export type ShotOrigin = {
  node: HTMLElement
  size: { width: number, height: number }
}

/**
 * How a fighter's shots look and where they start (a FighterSkin)
 */
export type ShotLook = {
  /** Glyph of the shot, such as ● or 🔥 */
  shot: string
  /** px to move the start to the right */
  shotX: number
}

/**
 * Measurements shared by every shot of a game. CSS fixes them (whatever the
 * glyph, a shot's box is as wide as ●), so they are read from the first
 * shot only and never again.
 */
export class ShotMetrics {
  /** clientWidth / clientHeight of a shot before it is shown */
  size: { width: number, height: number } | undefined
  /** Where a shown shot's bounding box sits relative to its style position */
  box: { dx: number, dy: number, width: number, height: number } | undefined
}

/**
 * A shot fired by the fighter. It is checked against the targets' positions
 * at the moment it was fired (the snapshot it was given). Its own position
 * is computed from where it started and how far it has moved, so it never
 * reads the page's layout while it moves.
 */
export class FighterShot implements Actor {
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
  #targets: TargetSnapshot

  /**
   * Bounding box at the start, before moving
   */
  #start: Rect

  /**
   * Distance travelled
   */
  #position = 0

  /**
   * Called when the shot destroys an enemy
   */
  #onDestroy: (enemy: HTMLElement) => void

  /**
   * @param fighter Fighter the shot is fired from
   * @param look How the fighter's shots look and where they start
   * @param direction Direction
   * @param targets Targets and where they are now
   * @param metrics Measurements shared by every shot of the game
   * @param onDestroy Called when the shot destroys an enemy
   */
  constructor (fighter: ShotOrigin, look: ShotLook, direction: ShotDirection, targets: TargetSnapshot, metrics: ShotMetrics, onDestroy: (enemy: HTMLElement) => void) {
    this.#direction = direction
    this.#targets = targets
    this.#onDestroy = onDestroy
    this.#node = document.createElement(TAGS.fighterShot)
    this.#node.textContent = look.shot
    if (/\p{Extended_Pictographic}/u.test(look.shot)) {
      this.#node.classList.add(STATE_CLASSES.emoji)
    }
    document.body.appendChild(this.#node)
    // Like v1.1.0, the shot's size is read before it is shown
    const size = metrics.size ??= { width: this.#node.clientWidth, height: this.#node.clientHeight }
    const top = parseInt(fighter.node.style.top) + (fighter.size.height / 2) - (size.height / 2) - 6
    const left = parseInt(fighter.node.style.left) + (fighter.size.width / 2) - (size.width / 2) - 6 + look.shotX
    this.#node.style.top = top + 'px'
    this.#node.style.left = left + 'px'
    this.#node.classList.add(STATE_CLASSES.active)
    const box = metrics.box ??= FighterShot.#measureBox(this.#node, top, left)
    this.#start = { left: left + box.dx, top: top + box.dy, right: left + box.dx + box.width, bottom: top + box.dy + box.height }
  }

  /**
   * Move one frame
   * @param frame The current frame
   * @returns False when the shot left the screen or hit an enemy
   */
  update (frame: Frame): boolean {
    this.#position += RULES.fighterShotSpeed
    this.#node.style.transform = this.#transform()
    return !this.#hitTest(frame)
  }

  /**
   * Remove the element
   */
  remove (): void {
    this.#node.remove()
  }

  /**
   * Movement from the start, as the transform moves the element
   * @returns Offset in x and y
   */
  #offset (): { x: number, y: number } {
    const p = this.#position
    const q = p / 4
    switch (this.#direction) {
      case 1: return { x: 0, y: -p }
      case 2: return { x: 0, y: p }
      case 3: return { x: -p, y: 0 }
      case 4: return { x: p, y: 0 }
      case 5: return { x: -q, y: -p }
      case 6: return { x: q, y: -p }
      case 7: return { x: -q, y: p }
      case 8: return { x: q, y: p }
    }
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
   * Where the shot is now, as getBoundingClientRect would give it
   * @returns Rect
   */
  get rect (): Rect {
    const { x, y } = this.#offset()
    return { left: this.#start.left + x, top: this.#start.top + y, right: this.#start.right + x, bottom: this.#start.bottom + y }
  }

  /**
   * Whether the shot has left the screen in its direction of travel
   * @param shot Rect of the shot
   * @param frame The current frame
   * @returns True if it has left the screen
   */
  #isOffScreen (shot: Rect, frame: Frame): boolean {
    switch (this.#direction) {
      case 1:
      case 5:
      case 6:
        return shot.top < 0
      case 2:
      case 7:
      case 8:
        return shot.top > frame.height
      case 3:
        return shot.left < 0
      case 4:
        return shot.left > frame.width
    }
  }

  /**
   * Hit test
   * @param frame The current frame
   * @returns True if the shot is finished
   */
  #hitTest (frame: Frame): boolean {
    const shot = this.rect
    if (this.#isOffScreen(shot, frame)) {
      return true
    }
    const enemy = this.#targets.hit(shot)
    if (!enemy) {
      return false
    }
    enemy.classList.add(STATE_CLASSES.hide)
    enemy.dataset.target = 'false'
    this.#onDestroy(enemy)
    return true
  }

  /**
   * Measure where a shown shot's bounding box sits relative to its style
   * position (read once per game)
   * @param node Shot element
   * @param top Style top
   * @param left Style left
   * @returns Offset and size of the box
   */
  static #measureBox (node: HTMLElement, top: number, left: number): { dx: number, dy: number, width: number, height: number } {
    const rect = node.getBoundingClientRect()
    return { dx: rect.left - left, dy: rect.top - top, width: rect.width, height: rect.height }
  }
}
