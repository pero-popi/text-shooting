import { t } from '../i18n'
import { FIGHTER_SKINS, fighterSkin, type FighterId } from './fighter-skins'
import styles from './control-bar.css?inline'
import theme from './theme.css?inline'
import { applyShadowStyles, SHADOW_MODE } from './shadow-styles'
import { RULES, type GameState } from './state'

/**
 * Tag name of the element that holds the control bar
 */
export const CONTROL_BAR_TAG = 'text-shooting-bar'

/**
 * Namespace of SVG elements
 */
const SVG_NS = 'http://www.w3.org/2000/svg'

/**
 * Lines of the icons on the bar's buttons (24 x 24, drawn as strokes)
 */
const ICONS = {
  reset: ['M3 12a9 9 0 1 0 3-6.7', 'M3 4v5h5'],
  soundOn: ['M11 5 6 9H3v6h3l5 4z', 'M15.5 8.5a5 5 0 0 1 0 7', 'M18.5 5.5a9 9 0 0 1 0 13'],
  soundOff: ['M11 5 6 9H3v6h3l5 4z', 'm16 9 6 6', 'm22 9-6 6'],
  end: ['M18 6 6 18', 'm6 6 12 12']
} as const

/**
 * The control bar: score, the fighter's emoji, life, bombs, a hint for what
 * to press next, and the Reset, sound and End buttons. The game starts from
 * the panel in the middle of the screen, not from the bar.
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
  #gauge: HTMLElement

  /**
   * Life as "7/10"
   */
  #lifeCount: HTMLElement

  /**
   * Score number
   */
  #score: HTMLElement

  /**
   * Bomb icons, or "none"
   */
  #bombs: HTMLElement

  /**
   * What to press next, while waiting and after game over
   */
  #hint: HTMLElement

  /**
   * @constructor
   */
  constructor () {
    this.host = document.createElement(CONTROL_BAR_TAG)
    this.root = this.host.attachShadow({ mode: SHADOW_MODE })
    applyShadowStyles(this.root, theme + styles)
    const bar = ControlBar.#element('div', 'bar')

    const top = ControlBar.#element('div', 'top')
    const score = ControlBar.#element('div', 'score')
    score.append('SCORE')
    this.#score = document.createElement('span')
    score.appendChild(this.#score)
    this.fighterButton = ControlBar.#button('fighter')
    this.fighterButton.setAttribute('aria-label', t('fighter'))
    this.fighterButton.title = t('fighterTitle')
    top.append(score, this.fighterButton)

    const life = ControlBar.#element('div', 'row life')
    const gauge = ControlBar.#element('div', 'gauge')
    this.#gauge = ControlBar.#element('div', 'fill')
    gauge.appendChild(this.#gauge)
    this.#lifeCount = ControlBar.#element('div', 'count')
    life.append(ControlBar.#label(t('life')), gauge, this.#lifeCount)

    const bombs = ControlBar.#element('div', 'row')
    this.#bombs = ControlBar.#element('div', 'bombs')
    bombs.append(ControlBar.#label(t('bombs')), this.#bombs)

    this.#picker = ControlBar.#element('div', 'picker')
    this.pickerButtons = FIGHTER_SKINS.map((skin) => {
      const button = ControlBar.#button('pick', skin.emoji)
      button.dataset.fighter = skin.id
      button.setAttribute('aria-label', t(skin.nameKey))
      button.title = t(skin.nameKey)
      return button
    })
    this.#picker.append(...this.pickerButtons)

    this.#hint = ControlBar.#element('div', 'hint')

    const buttons = ControlBar.#element('div', 'buttons')
    this.resetButton = ControlBar.#button('reset')
    this.resetButton.append(ControlBar.#icon(ICONS.reset), ControlBar.#text(t('reset')))
    this.soundButton = ControlBar.#button('sound')
    this.soundButton.title = t('soundTitle')
    this.endButton = ControlBar.#button('end')
    this.endButton.append(ControlBar.#icon(ICONS.end), ControlBar.#text(t('end')))
    buttons.append(this.resetButton, this.soundButton, this.endButton)

    bar.append(top, life, bombs, this.#picker, this.#hint, buttons)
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
    const life = Math.min(Math.max(state.life, 0), RULES.maxLife)
    this.#gauge.style.width = `${life / RULES.maxLife * 100}%`
    this.#gauge.classList.toggle('is-low', life <= 3)
    this.#lifeCount.textContent = `${life}/${RULES.maxLife}`
    this.#bombs.textContent = state.bombs > 0 ? '💥'.repeat(state.bombs) : t('noBombs')
    const hint = { idle: t('idleHint'), playing: '', gameover: t('gameOverHint') }[state.phase]
    this.#hint.textContent = hint
    this.#hint.hidden = hint === ''
    this.resetButton.disabled = state.phase === 'idle'
  }

  /**
   * Show whether sound effects are on
   * @param enabled True if sound effects play
   */
  renderSound (enabled: boolean): void {
    this.soundButton.replaceChildren(
      ControlBar.#icon(enabled ? ICONS.soundOn : ICONS.soundOff),
      ControlBar.#text(enabled ? t('soundOn') : t('soundOff'))
    )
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
   * Create the label of a row
   * @param text Label
   * @returns Element
   */
  static #label (text: string): HTMLElement {
    const label = ControlBar.#element('div', 'label')
    label.textContent = text
    return label
  }

  /**
   * Create the text of a button
   * @param text Text
   * @returns Element
   */
  static #text (text: string): HTMLElement {
    const span = document.createElement('span')
    span.textContent = text
    return span
  }

  /**
   * Create a line icon, hidden from screen readers (the button has text)
   * @param lines Path data of each line
   * @returns SVG element
   */
  static #icon (lines: readonly string[]): SVGSVGElement {
    const svg = document.createElementNS(SVG_NS, 'svg')
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.setAttribute('aria-hidden', 'true')
    for (const line of lines) {
      const path = document.createElementNS(SVG_NS, 'path')
      path.setAttribute('d', line)
      svg.appendChild(path)
    }
    return svg
  }

  /**
   * Create a button
   * @param name Name used by tests and styles
   * @param label Text, if any
   * @returns Button
   */
  static #button (name: string, label = ''): HTMLButtonElement {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = label
    button.dataset.name = name
    return button
  }
}

export default ControlBar
