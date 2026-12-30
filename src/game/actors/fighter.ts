import type { Actor } from '../core/loop'
import { DEFAULT_FIGHTER, fighterSkin, type FighterSkin } from './fighter-skins'
import { EMPTY_RECT, type Rect } from '../core/rect'
import { Scheduler } from '../core/scheduler'
import type { Sound } from '../sound'
import { RULES } from '../core/state'
import { BODY_CLASSES, PANEL_TAGS, STATE_CLASSES, TAGS } from '../ui/tags'

/**
 * How long the damage effect is shown, in milliseconds
 */
const DAMAGE_EFFECT = 300

/**
 * What the fighter asks the game to do
 */
export type FighterActions = {
  /** Fire one round of shots */
  fire: () => void
  /** Use a bomb */
  bomb: () => void
}

/**
 * The player's fighter. It follows the mouse, fires while Z is held and
 * uses a bomb on X. It owns its keyboard and mouse listeners and its timers,
 * so stop() and remove() leave nothing running.
 */
export class Fighter implements Actor {
  /**
   * Element
   */
  #node: HTMLElement

  /**
   * Listeners and timers of this fighter
   */
  #scheduler = new Scheduler()

  /**
   * Sound effects
   */
  #sound: Sound

  /**
   * What the fighter asks the game to do
   */
  #actions: FighterActions

  /**
   * Where the mouse is
   */
  #mouse: { x: number, y: number }

  /**
   * Size of the element (clientWidth / clientHeight), measured once at start.
   * CSS fixes the size, so it never changes during a game.
   */
  #size = { width: 0, height: 0 }

  /**
   * Where the element's bounding box sits relative to its style position.
   * The fighter is rotated, so its box is larger than its size and offset.
   */
  #box = { dx: 0, dy: 0, width: 0, height: 0 }

  /**
   * Position written to the element's style
   */
  #top = 0
  #left = 0

  /**
   * Whether Z is held and the fighter is firing
   */
  #isAttack = false

  /**
   * Timer of the next shot
   */
  #shotTimer: ReturnType<typeof setTimeout> | undefined

  /**
   * Timer that ends the damage effect
   */
  #damageTimer: ReturnType<typeof setTimeout> | undefined

  /**
   * @param sound Sound effects
   * @param actions What the fighter asks the game to do
   * @param mouseX Mouse X position
   * @param mouseY Mouse Y position
   */
  constructor (sound: Sound, actions: FighterActions, mouseX: number, mouseY: number, skin: FighterSkin = fighterSkin(DEFAULT_FIGHTER)) {
    this.#sound = sound
    this.#actions = actions
    this.#mouse = { x: mouseX, y: mouseY }
    this.#node = document.createElement(TAGS.fighter)
    this.#applySkin(skin)
  }

  /**
   * Change the emoji. The element keeps its size whatever the emoji, so
   * its box does not need measuring again.
   * @param skin New skin
   */
  setSkin (skin: FighterSkin): void {
    this.#applySkin(skin)
  }

  /**
   * Element
   */
  get node (): HTMLElement {
    return this.#node
  }

  /**
   * Whether the fighter is hidden (mouse outside the page, or game over)
   */
  get hidden (): boolean {
    return this.#node.classList.contains(STATE_CLASSES.hide)
  }

  /**
   * Size of the element, as clientWidth / clientHeight would give it.
   * A hidden fighter (display: none) has no size, as in the DOM.
   */
  get size (): { width: number, height: number } {
    return this.hidden ? { width: 0, height: 0 } : this.#size
  }

  /**
   * Position written to the element's style, in pixels
   */
  get position (): { top: number, left: number } {
    return { top: this.#top, left: this.#left }
  }

  /**
   * Bounding box on screen, as getBoundingClientRect would give it, without
   * reading the layout. A hidden fighter has an empty box, as in the DOM.
   */
  get rect (): Rect {
    if (this.hidden) {
      return EMPTY_RECT
    }
    const left = this.#left + this.#box.dx
    const top = this.#top + this.#box.dy
    return { left, top, right: left + this.#box.width, bottom: top + this.#box.height }
  }

  /**
   * Number of listeners and timers still active
   */
  get activeTasks (): number {
    return this.#scheduler.size
  }

  /**
   * Put the fighter on the page at the mouse position and start
   * listening to the keyboard and mouse
   */
  start (): void {
    // Take the focus off the page (for example a search field), so that
    // nothing on the page reacts while the game is played
    const focused = document.activeElement
    if (focused instanceof HTMLElement && focused !== document.body) {
      focused.blur()
    }
    document.body.appendChild(this.#node)
    this.#node.classList.remove(STATE_CLASSES.hide)
    document.body.classList.add(BODY_CLASSES.playing)
    // Listen on window in the capture phase, before the page and its input
    // fields, so that Z and X always go to the game while it is being played
    this.#scheduler.addEventListener(window, 'keydown', (event) => {
      if (!Fighter.#isGameKey(event)) {
        return
      }
      event.preventDefault()
      event.stopPropagation()
      if (event.code === 'KeyZ') {
        this.#attack()
      } else if (!this.hidden) {
        this.#actions.bomb()
      }
    }, { capture: true })
    this.#scheduler.addEventListener(window, 'keyup', (event) => {
      // Letting go of Z always stops firing, also when Ctrl, Alt or Meta was
      // pressed in the meantime and the key itself is left to the page
      if (event.code === 'KeyZ') {
        this.#cancel()
      }
      if (!Fighter.#isGameKey(event)) {
        return
      }
      event.preventDefault()
      event.stopPropagation()
    }, { capture: true })
    // Without the focus (another window, or an iframe that was clicked), the
    // page is not told when Z is let go
    this.#scheduler.addEventListener(window, 'blur', () => this.#cancel())
    this.#scheduler.addEventListener(document, 'mouseover', (event) => this.#setPosition(event))
    this.#scheduler.addEventListener(document, 'mousemove', (event) => this.#setPosition(event))
    this.#scheduler.addEventListener(document, 'mouseout', () => {
      this.#node.classList.add(STATE_CLASSES.hide)
    })
    this.#measure()
  }

  /**
   * Follow the mouse (called every frame)
   * @returns Always true; the fighter stays until the game removes it
   */
  update (): boolean {
    this.#place()
    return true
  }

  /**
   * Show the damage effect
   * @returns False if the fighter is hidden and takes no damage
   */
  damage (): boolean {
    if (this.hidden) {
      return false
    }
    this.#scheduler.clearTimeout(this.#damageTimer)
    this.#node.classList.add(STATE_CLASSES.damage)
    this.#damageTimer = this.#scheduler.setTimeout(() => {
      this.#node.classList.remove(STATE_CLASSES.damage)
    }, DAMAGE_EFFECT)
    return true
  }

  /**
   * Stop listening and firing, and hide the fighter (game over)
   */
  stop (): void {
    this.#scheduler.clear()
    this.#isAttack = false
    this.#node.classList.add(STATE_CLASSES.hide)
    document.body.classList.remove(BODY_CLASSES.playing)
  }

  /**
   * Stop everything and take the fighter off the page
   */
  remove (): void {
    this.stop()
    this.#node.remove()
  }

  /**
   * Whether a key is one of the game's keys: Z or X without Ctrl, Alt or
   * Meta, so that shortcuts such as Ctrl+Z still reach the page
   * @param event Keyboard event
   * @returns True for the game's keys
   */
  static #isGameKey (event: KeyboardEvent): boolean {
    return (event.code === 'KeyZ' || event.code === 'KeyX') &&
      !event.ctrlKey && !event.altKey && !event.metaKey
  }

  /**
   * Move the element to the mouse position
   */
  #place (): void {
    const { width, height } = this.size
    this.#top = this.#mouse.y - (height / 2)
    this.#left = this.#mouse.x - (width / 2)
    this.#node.style.top = this.#top + 'px'
    this.#node.style.left = this.#left + 'px'
  }

  /**
   * Show the skin's emoji
   * @param skin Skin
   */
  #applySkin (skin: FighterSkin): void {
    this.#node.dataset.emoji = skin.emoji
  }

  /**
   * Measure the size and the bounding box once, at start, then place
   */
  #measure (): void {
    this.#size = { width: this.#node.clientWidth, height: this.#node.clientHeight }
    this.#place()
    const rect = this.#node.getBoundingClientRect()
    this.#box = { dx: rect.left - this.#left, dy: rect.top - this.#top, width: rect.width, height: rect.height }
  }

  /**
   * Track the mouse and show the fighter again
   * @param event Mouse event
   */
  #setPosition (event: MouseEvent): void {
    this.#mouse = { x: event.clientX, y: event.clientY }
    // Over the control bar and the panel in the middle of the screen the
    // fighter hides, so the normal cursor can press their buttons. From
    // outside their shadow roots, events inside them have the host element
    // as their target.
    if (event.target instanceof Element && PANEL_TAGS.includes(event.target.localName)) {
      this.#node.classList.add(STATE_CLASSES.hide)
      return
    }
    if (this.hidden) {
      this.#node.classList.remove(STATE_CLASSES.hide)
    }
  }

  /**
   * Start firing
   */
  #attack (): void {
    if (!this.#isAttack) {
      this.#isAttack = true
      this.#shot()
    }
  }

  /**
   * Fire once, then again after the shot interval while Z is held. A hidden
   * fighter does not fire but keeps the timer, so it goes on when it is back.
   */
  #shot (): void {
    if (!this.hidden) {
      this.#actions.fire()
      this.#sound.play('shot')
    }
    if (this.#isAttack) {
      this.#shotTimer = this.#scheduler.setTimeout(() => {
        this.#shot()
      }, RULES.shotInterval)
    }
  }

  /**
   * Stop firing
   */
  #cancel (): void {
    this.#scheduler.clearTimeout(this.#shotTimer)
    this.#isAttack = false
  }
}
