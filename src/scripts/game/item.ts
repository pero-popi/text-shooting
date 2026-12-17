import type { Actor } from './loop'
import { intersects, rectOf } from './rect'
import type { ItemKind } from './state'

/**
 * Icon of each kind of item
 */
const ICONS: Record<ItemKind, string> = {
  bomb: '💥',
  life: '🏥',
  power: '🆙'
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
   * Fighter element
   */
  #fighter: HTMLElement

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
   * @param fighter Fighter element
   * @param onPick Called when the fighter picks the item up
   */
  constructor (kind: ItemKind, fighter: HTMLElement, onPick: (kind: ItemKind) => void) {
    this.#kind = kind
    this.#fighter = fighter
    this.#onPick = onPick
    this.#node = document.createElement('item')
    this.#node.innerHTML = ICONS[kind]
    document.body.appendChild(this.#node)
  }

  /**
   * Move one frame
   * @returns False when the fighter picked the item up
   */
  update (): boolean {
    this.#posX += this.#speedX
    this.#posY += this.#speedY
    const radius = (this.#node.clientWidth / 2)
    if (this.#posX < 0 + radius || this.#posX > window.innerWidth - radius) {
      this.#speedX = -this.#speedX
    }
    if (this.#posY < 0 + radius || this.#posY > window.innerHeight - radius) {
      this.#speedY = -this.#speedY
    }
    this.#node.style.top = this.#posY + 'px'
    this.#node.style.left = this.#posX + 'px'
    if (intersects(rectOf(this.#node), rectOf(this.#fighter))) {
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
