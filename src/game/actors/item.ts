import type { Actor, Frame } from '../core/loop'
import { intersects, type Rect } from '../core/rect'
import { RULES, type ItemKind } from '../core/state'
import { TAGS } from '../ui/tags'

/**
 * Icon of each kind of item
 */
export const ITEM_ICONS: Record<ItemKind, string> = {
  bomb: '💥',
  life: '❤️',
  power: '⚡'
}

/**
 * An item that bounces around the screen until the fighter picks it up
 */
export class Item implements Actor {
  /**
   * Element
   */
  #node: HTMLElement

  /**
   * Kind of item
   */
  #kind: ItemKind

  /**
   * Where the fighter is now
   */
  #fighter: () => Rect

  /**
   * Radius used for bouncing (half of clientWidth), read once
   */
  #radius: number

  /**
   * Where the element's box sits relative to its style position, read once
   */
  #box: { dx: number, dy: number, width: number, height: number }

  /**
   * Position written to the element's style
   */
  #left = 100
  #top = 50

  /**
   * Speed in X direction; the sign changes when it bounces
   */
  #speedX: number = RULES.itemSpeedX

  /**
   * Speed in Y direction; the sign changes when it bounces
   */
  #speedY: number = RULES.itemSpeedY

  /**
   * Called when the fighter picks the item up
   */
  #onPick: (kind: ItemKind) => void

  /**
   * @param kind Kind of item
   * @param fighter Where the fighter is now
   * @param onPick Called when the fighter picks the item up
   */
  constructor (kind: ItemKind, fighter: () => Rect, onPick: (kind: ItemKind) => void) {
    this.#kind = kind
    this.#fighter = fighter
    this.#onPick = onPick
    this.#node = document.createElement(TAGS.item)
    this.#node.textContent = ITEM_ICONS[kind]
    document.body.appendChild(this.#node)
    // CSS fixes the item's size, so measure it once instead of every frame
    this.#radius = (this.#node.clientWidth / 2)
    this.#node.style.top = this.#top + 'px'
    this.#node.style.left = this.#left + 'px'
    const rect = this.#node.getBoundingClientRect()
    this.#box = { dx: rect.left - this.#left, dy: rect.top - this.#top, width: rect.width, height: rect.height }
  }

  /**
   * Where the item is now
   */
  get rect (): Rect {
    const left = this.#left + this.#box.dx
    const top = this.#top + this.#box.dy
    return { left, top, right: left + this.#box.width, bottom: top + this.#box.height }
  }

  /**
   * Move one frame
   * @param frame The current frame
   * @returns False when the fighter picked the item up
   */
  update (frame: Frame): boolean {
    this.#left += this.#speedX * frame.step
    this.#top += this.#speedY * frame.step
    const radius = this.#radius
    // At an edge it turns inwards. Only changing the sign would make it tremble
    // there when the next step is too short to bring it back inside.
    if (this.#left < radius) {
      this.#speedX = RULES.itemSpeedX
    } else if (this.#left > frame.width - radius) {
      this.#speedX = -RULES.itemSpeedX
    }
    if (this.#top < radius) {
      this.#speedY = RULES.itemSpeedY
    } else if (this.#top > frame.height - radius) {
      this.#speedY = -RULES.itemSpeedY
    }
    this.#node.style.top = this.#top + 'px'
    this.#node.style.left = this.#left + 'px'
    if (intersects(this.rect, this.#fighter())) {
      this.#onPick(this.#kind)
      return false
    }
    return true
  }

  /**
   * Remove the element
   */
  remove (): void {
    this.#node.remove()
  }
}
