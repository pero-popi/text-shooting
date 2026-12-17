import type Fighter from './fighter'

/**
 * Enemy shot
 * @public
 */
class ShotEnemy {
  /**
   * Damage sound
   */
  static damageSound: HTMLAudioElement

  /**
   * Enemy
   */
  #enemy: HTMLElement

  /**
   * Fighter
   */
  #fighter: Fighter

  /**
   * Fighter position
   */
  #fighterRect!: DOMRect

  /**
   * Element
   */
  #node: HTMLElement | null

  /**
   * Element position
   */
  #nodeRect!: DOMRect

  /**
   * Angle
   */
  #angle!: number

  /**
   * Movement speed
   */
  #speed = 5

  /**
   * Static initialization
   * @static
   */
  static {
    ShotEnemy.damageSound = document.getElementById('text-shooting-damage2') as HTMLAudioElement
  }

  /**
   * @constructor
   * @param enemy Enemy
   * @param fighter Fighter
   */
  constructor (enemy: HTMLElement, fighter: Fighter) {
    this.#enemy = enemy
    this.#fighter = fighter
    this.#node = document.createElement('shot-enemy')
    this.#node.innerHTML = '●'
    document.body.appendChild(this.#node)
  }

  /**
   * Create
   */
  create (): void {
    const rect = this.#enemy.getBoundingClientRect()
    this.#node!.style.top = rect.top + (rect.height / 2) - (rect.height / 2) - 2 + 'px'
    this.#node!.style.left = rect.left + (rect.width / 2) - (rect.width / 2) - 2 + 'px'
    this.#node!.classList.add('is-active')
    this.#fighterRect = this.#fighter.node.getBoundingClientRect()
    this.#nodeRect = this.#node!.getBoundingClientRect()
    this.#angle = Math.atan2((this.#fighterRect.top - this.#nodeRect.top), (this.#fighterRect.left - this.#nodeRect.left))
    if (this.#nodeRect.top !== -2 && this.#nodeRect.left !== -2) {
      this.#move()
    } else {
      this.#remove()
    }
  }

  /**
   * Move
   */
  #move (): void {
    if (!this.#node || this.#node.classList.contains('is-hide')) {
      return
    }
    const rect = this.#node.getBoundingClientRect()
    this.#node.style.top = rect.top + (Math.sin(this.#angle) * this.#speed) + 'px'
    this.#node.style.left = rect.left + (Math.cos(this.#angle) * this.#speed) + 'px'
    if (!this.#hitTest()) {
      requestAnimationFrame(this.#move.bind(this))
    }
  }

  /**
   * Hit test
   * @returns True if there is a collision
   */
  #hitTest (): boolean {
    if (!this.#node) {
      return true
    }
    const shot = (() => {
      const rect = this.#node.getBoundingClientRect()
      return {
        top: rect.top,
        left: rect.left,
        right: rect.left + rect.width,
        bottom: rect.top + rect.height
      }
    })()
    if (shot.top < 0 || shot.top > window.innerHeight || shot.left < 0 || shot.left > window.innerWidth) {
      this.#remove()
      return true
    }
    const fighter = (() => {
      const rect = this.#fighter.node.getBoundingClientRect()
      return {
        top: rect.top,
        left: rect.left,
        right: rect.left + rect.width,
        bottom: rect.top + rect.height
      }
    })()
    if (shot.left < fighter.right && shot.top < fighter.bottom && shot.right > fighter.left && shot.bottom > fighter.top) {
      this.#remove()
      this.#fighter.damage()
      ShotEnemy.damageSound.pause()
      ShotEnemy.damageSound.currentTime = 0
      ShotEnemy.damageSound.play()
      return true
    }
    return false
  }

  /**
   * Remove
   */
  #remove (): void {
    this.#node!.classList.add('is-hide')
    this.#node!.innerHTML = ''
    this.#node = null
  }
}

export default ShotEnemy
