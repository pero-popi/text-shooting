import { t } from '../i18n'
import { FIGHTER_SKINS, fighterSkin, type FighterId } from './fighter-skins'
import styles from './control-bar.css?inline'
import { RULES, type GameState } from './state'

/**
 * Tag name of the element that holds the control bar
 */
export const CONTROL_BAR_TAG = 'text-shooting-bar'

/**
 * The control bar: Start, Reset and End buttons, score, life and bombs.
 * It lives in a closed shadow root, so the page's CSS cannot reach it and
 * the stage never splits its text.
 * @public
 */
class ControlBar {
  /**
   * Element placed on the page
   */
  readonly host: HTMLElement

  /**
   * Shadow root that holds the bar (kept here because it is closed)
   */
  readonly root: ShadowRoot

  /**
   * Start button
   */
  readonly startButton: HTMLButtonElement

  /**
   * Reset button
   */
  readonly resetButton: HTMLButtonElement

  /**
   * End button
   */
  readonly endButton: HTMLButtonElement

  /**
   * Turns sound effects on and off. It can be pressed in every phase.
   */
  readonly soundButton: HTMLButtonElement

  /**
   * Shows the fighter's emoji and opens the list of emoji to choose from
   */
  readonly fighterButton: HTMLButtonElement

  /**
   * One button per emoji in the list, in FIGHTER_SKINS order
   */
  readonly pickerButtons: HTMLButtonElement[]

  /**
   * List of emoji to choose from, shown only while open
   */
  #picker: HTMLElement

  /**
   * Life gauge
   */
  #life: HTMLElement

  /**
   * Score number
   */
  #score: HTMLElement

  /**
   * Bomb icons
   */
  #bombs: HTMLElement

  /**
   * @constructor
   */
  constructor () {
    this.host = document.createElement(CONTROL_BAR_TAG)
    this.root = this.host.attachShadow({ mode: 'closed' })
    ControlBar.#applyStyles(this.root)
    const bar = document.createElement('div')
    bar.className = 'bar'
    this.#life = ControlBar.#element('div', 'life')
    const score = ControlBar.#element('div', 'score')
    score.append('SCORE\u00a0\u00a0')
    this.#score = document.createElement('span')
    score.appendChild(this.#score)
    this.#bombs = ControlBar.#element('div', 'bombs')
    const buttons = ControlBar.#element('div', 'buttons')
    this.startButton = ControlBar.#button(t('start'), 'start')
    this.resetButton = ControlBar.#button(t('reset'), 'reset')
    this.endButton = ControlBar.#button(t('end'), 'end')
    this.soundButton = ControlBar.#button('', 'sound')
    this.soundButton.setAttribute('aria-label', t('sound'))
    this.soundButton.title = t('soundTitle')
    buttons.append(this.startButton, this.resetButton, this.endButton, this.soundButton)
    this.fighterButton = ControlBar.#button('', 'fighter')
    this.fighterButton.setAttribute('aria-label', t('fighter'))
    this.fighterButton.title = t('fighterTitle')
    this.#picker = ControlBar.#element('div', 'picker')
    this.#picker.hidden = true
    this.pickerButtons = FIGHTER_SKINS.map((skin) => {
      const button = ControlBar.#button(skin.emoji, 'pick')
      button.dataset.fighter = skin.id
      return button
    })
    this.#picker.append(...this.pickerButtons)
    bar.append(this.fighterButton, this.#life, score, this.#bombs, this.#picker, buttons)
    this.root.appendChild(bar)
    this.renderSound(false)
    this.renderFighter('airplane')
    this.closePicker()
  }

  /**
   * Put the bar on the page
   */
  create (): void {
    document.documentElement.appendChild(this.host)
  }

  /**
   * Take the bar off the page
   */
  remove (): void {
    this.host.remove()
  }

  /**
   * Update the display and which buttons can be pressed
   * @param state Game state
   */
  render (state: GameState): void {
    if (state.score < RULES.scoreDisplayLimit) {
      this.#score.textContent = state.score.toLocaleString()
    }
    this.#life.textContent = '▃'.repeat(Math.max(state.life, 0))
    this.#bombs.textContent = '💥'.repeat(Math.max(state.bombs, 0))
    this.startButton.disabled = state.phase !== 'idle'
    this.resetButton.disabled = state.phase === 'idle'
  }

  /**
   * Show whether sound effects are on
   * @param enabled True if sound effects play
   */
  renderSound (enabled: boolean): void {
    this.soundButton.textContent = enabled ? '🔊' : '🔇'
    this.soundButton.setAttribute('aria-pressed', String(enabled))
  }

  /**
   * Show the chosen fighter on its button and in the list
   * @param id Chosen fighter
   */
  renderFighter (id: FighterId): void {
    this.fighterButton.textContent = fighterSkin(id).emoji
    this.pickerButtons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.fighter === id))
    })
  }

  /**
   * Whether the list of emoji is open
   */
  get pickerOpen (): boolean {
    return !this.#picker.hidden
  }

  /**
   * Open the list of emoji
   */
  openPicker (): void {
    this.#picker.hidden = false
    this.fighterButton.setAttribute('aria-expanded', 'true')
  }

  /**
   * Close the list of emoji
   */
  closePicker (): void {
    this.#picker.hidden = true
    this.fighterButton.setAttribute('aria-expanded', 'false')
  }

  /**
   * Add the bar's styles. Constructed style sheets are tried first because
   * a page's Content Security Policy may block <style> elements.
   * @param root Shadow root
   */
  static #applyStyles (root: ShadowRoot): void {
    try {
      const sheet = new CSSStyleSheet()
      sheet.replaceSync(styles)
      root.adoptedStyleSheets = [sheet]
    } catch {
      const style = document.createElement('style')
      style.textContent = styles
      root.appendChild(style)
    }
  }

  /**
   * Create an element with a class
   * @param tag Tag name
   * @param className Class name
   * @returns Element
   */
  static #element (tag: 'div', className: string): HTMLElement {
    const element = document.createElement(tag)
    element.className = className
    return element
  }

  /**
   * Create a button
   * @param label Label
   * @param name Name used by tests and styles
   * @returns Button
   */
  static #button (label: string, name: string): HTMLButtonElement {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = label
    button.dataset.name = name
    return button
  }
}

export default ControlBar
