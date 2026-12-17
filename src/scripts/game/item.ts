import type { Actor, Frame } from './loop'
import { intersects, type Rect } from './rect'
import type { ItemKind } from './state'

/**
 * Icon of each kind of item
 */
const ICONS: Record<ItemKind, string> = {
  bomb: '💥',
  life: '❤️',
  power: '⚡'
}

/**
 * An item that bounces around the screen until the fighter picks it up
 * @public
 */
class Item implements Actor {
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
   * X position
   */
  #posX = 100

  /**
   * Y position
   */
  #posY = 50

  /**
   * Speed in X direction
   */
  #speedX = 2

  /**
   * Speed in Y direction
   */
  #speedY = 1

  /**
   * Called when the fighter picks the item up
   */
  #onPick: (kind: ItemKind) => void

  /**
   * @constructor
   * @param kind Kind of item
   * @param fighter Where the fighter is now
   * @param onPick Called when the fighter picks the item up
   */
  constructor (kind: ItemKind, fighter: () => Rect, onPick: (kind: ItemKind) => void) {
    this.#kind = kind
    this.#fighter = fighter
    this.#onPick = onPick
    this.#node = document.createElement('item')
    this.#node.innerHTML = ICONS[kind]
    document.body.appendChild(this.#node)
    // CSS fixes the item's size, so measure it once instead of every frame
    this.#radius = (this.#node.clientWidth / 2)
    this.#node.style.top = this.#posY + 'px'
    this.#node.style.left = this.#posX + 'px'
    const rect = this.#node.getBoundingClientRect()
    this.#box = { dx: rect.left - this.#posX, dy: rect.top - this.#posY, width: rect.width, height: rect.height }
  }

  /**
   * Where the item is now
   */
  get rect (): Rect {
    const left = this.#posX + this.#box.dx
    const top = this.#posY + this.#box.dy
    return { left, top, right: left + this.#box.width, bottom: top + this.#box.height }
  }

  /**
   * Move one frame
   * @param frame The current frame
   * @returns False when the fighter picked the item up
   */
  update (frame: Frame): boolean {
    this.#posX += this.#speedX
    this.#posY += this.#speedY
    const radius = this.#radius
    if (this.#posX < 0 + radius || this.#posX > frame.width - radius) {
      this.#speedX = -this.#speedX
    }
    if (this.#posY < 0 + radius || this.#posY > frame.height - radius) {
      this.#speedY = -this.#speedY
    }
    this.#node.style.top = this.#posY + 'px'
    this.#node.style.left = this.#posX + 'px'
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

export default Item
