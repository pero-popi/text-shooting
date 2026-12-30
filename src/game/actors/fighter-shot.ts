import type { Actor, Frame } from '../core/loop'
import type { Rect } from '../core/rect'
import type { TargetSnapshot } from '../page/target-snapshot'
import { RULES } from '../core/state'
import { STATE_CLASSES, TAGS } from '../ui/tags'

/**
 * Directions a fighter shot can fly in: how far it moves in x and y for each
 * pixel travelled. Every direction goes up or down.
 */
const DIRECTIONS = {
  up: { x: 0, y: -1 },
  upLeft: { x: -1 / 4, y: -1 },
  upRight: { x: 1 / 4, y: -1 },
  down: { x: 0, y: 1 },
  downLeft: { x: -1 / 4, y: 1 },
  downRight: { x: 1 / 4, y: 1 }
} as const

export type ShotDirection = keyof typeof DIRECTIONS

/**
 * Directions fired at each shot level
 */
export const SHOT_PATTERNS: Record<number, readonly ShotDirection[]> = {
  0: ['up'],
  1: ['up', 'upLeft', 'upRight'],
  2: ['up', 'down', 'upLeft', 'upRight', 'downLeft', 'downRight']
}

/**
 * What a shot needs to know about the fighter that fires it
 */
export type ShotOrigin = {
  /** Position of its element on screen, before rotation */
  position: { top: number, left: number }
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
   * Called when the shot hits an enemy, which must destroy it at once
   */
  #onDestroy: (enemy: HTMLElement) => void

  /**
   * @param fighter Fighter the shot is fired from
   * @param look How the fighter's shots look and where they start
   * @param direction Direction
   * @param targets Targets and where they are now
   * @param metrics Measurements shared by every shot of the game
   * @param onDestroy Called when the shot hits an enemy, to destroy it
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
    const top = Math.trunc(fighter.position.top) + (fighter.size.height / 2) - (size.height / 2) - 6
    const left = Math.trunc(fighter.position.left) + (fighter.size.width / 2) - (size.width / 2) - 6 + look.shotX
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
    this.#position += RULES.fighterShotSpeed * frame.step
    const { x, y } = this.#offset()
    this.#node.style.transform = `translate(${x}px, ${y}px)`
    return !this.#hitTest(frame)
  }

  /**
   * Remove the element
   */
  remove (): void {
    this.#node.remove()
  }

  /**
   * Movement from the start
   * @returns Offset in x and y
   */
  #offset (): { x: number, y: number } {
    const { x, y } = DIRECTIONS[this.#direction]
    return { x: x * this.#position, y: y * this.#position }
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
    return DIRECTIONS[this.#direction].y < 0 ? shot.top < 0 : shot.top > frame.height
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
