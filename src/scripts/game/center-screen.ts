import { t } from '../i18n'
import { FIGHTER_SKINS, type FighterId } from './fighter-skins'
import styles from './center-screen.css?inline'
import { applyShadowStyles, SHADOW_MODE } from './shadow-styles'
import theme from './theme.css?inline'

/**
 * Tag name of the element that holds the panel in the middle of the screen
 */
export const CENTER_SCREEN_TAG = 'text-shooting-center'

/**
 * Which panel is shown
 */
export type CenterMode = 'hidden' | 'start' | 'gameover'

/**
 * The panel in the middle of the screen, over a dim veil: the start screen
 * while waiting, and the game over panel. Like the control bar, it lives in
 * a closed shadow root, so the page's CSS cannot reach it and the stage
 * never splits its text. The veil lets clicks and scrolling through to the
 * page; only the panel itself can be clicked.
 * @public
 */
class CenterScreen {
  /**
   * Element placed on the page
   */
  readonly host: HTMLElement

  /**
   * Shadow root that holds the panel (kept here because it is closed)
   */
  readonly root: ShadowRoot

  /**
   * Start game button of the start screen
   */
  readonly startButton: HTMLButtonElement

  /**
   * Play again button of the game over panel
   */
  readonly againButton: HTMLButtonElement

  /**
   * One button per emoji in the list, in FIGHTER_SKINS order
   */
  readonly pickerButtons: HTMLButtonElement[]

  /**
   * Start screen
   */
  #start: HTMLElement

  /**
   * List of emoji to choose from, with its heading and note
   */
  #choose: HTMLElement

  /**
   * Game over panel
   */
  #over: HTMLElement

  /**
   * Final score on the game over panel
   */
  #score: HTMLElement

  /**
   * Panel shown now
   */
  #mode: CenterMode = 'hidden'

  /**
   * @constructor
   */
  constructor () {
    this.host = document.createElement(CENTER_SCREEN_TAG)
    this.root = this.host.attachShadow({ mode: SHADOW_MODE })
    applyShadowStyles(this.root, theme + styles)
    const veil = element('div', 'veil')

    this.#start = element('section', 'panel start')
    const title = element('div', 'title')
    title.textContent = 'TEXT SHOOTING'
    const tagline = element('p', 'tagline')
    tagline.textContent = t('tagline')
    this.#choose = element('div', 'choose')
    const chooseTitle = element('p', 'choose-title')
    chooseTitle.textContent = t('chooseFighter')
    const picker = element('div', 'picker')
    this.pickerButtons = FIGHTER_SKINS.map((skin) => {
      const button = buttonElement(skin.emoji, 'pick')
      button.dataset.fighter = skin.id
      button.setAttribute('aria-label', t(skin.nameKey))
      button.title = t(skin.nameKey)
      return button
    })
    picker.append(...this.pickerButtons)
    const chooseNote = element('p', 'note')
    chooseNote.textContent = t('chooseLater')
    this.#choose.append(chooseTitle, picker, chooseNote)
    this.startButton = buttonElement('', 'start')
    this.startButton.className = 'primary'
    this.startButton.append(textElement('span', t('startGame')), keyElement('Enter', 'enter'))
    const keys = element('div', 'keys')
    keys.append(
      keyHint('Z', t('shot')),
      keyHint('X', t('bomb')),
      textElement('span', t('moveWithMouse'))
    )
    this.#start.append(title, tagline, this.#choose, this.startButton, keys)

    this.#over = element('section', 'panel over')
    const overTitle = element('div', 'over-title')
    overTitle.textContent = 'GAME OVER'
    const overText = element('p', 'tagline')
    overText.textContent = t('gameOverText')
    const result = element('div', 'result')
    const scoreLabel = element('div', 'score-label')
    scoreLabel.textContent = 'SCORE'
    this.#score = element('div', 'score')
    const destroyed = element('div', 'destroyed')
    destroyed.textContent = t('destroyedText')
    result.append(scoreLabel, this.#score, destroyed)
    this.againButton = buttonElement('', 'again')
    this.againButton.className = 'primary'
    this.againButton.append(textElement('span', t('playAgain')), keyElement('Enter', 'enter'))
    const againNote = element('p', 'note')
    againNote.textContent = t('playAgainNote')
    this.#over.append(overTitle, overText, result, this.againButton, againNote)

    this.root.append(veil, this.#start, this.#over)
    this.#render()
  }

  /**
   * Panel shown now
   */
  get mode (): CenterMode {
    return this.#mode
  }

  /**
   * Whether the list of emoji is shown on the start screen
   */
  get choosing (): boolean {
    return !this.#choose.hidden
  }

  /**
   * Put the element on the page (nothing is shown until show...)
   */
  create (): void {
    document.documentElement.appendChild(this.host)
  }

  /**
   * Take the element off the page
   */
  remove (): void {
    this.host.remove()
  }

  /**
   * Show the start screen and move the focus to Start game, so Enter starts
   * @param choosing True to show the list of emoji
   */
  showStart (choosing: boolean): void {
    this.#mode = 'start'
    this.#choose.hidden = !choosing
    this.#render()
    this.startButton.focus({ preventScroll: true })
  }

  /**
   * Show the game over panel and move the focus to Play again
   * @param score Final score
   */
  showGameOver (score: number): void {
    this.#mode = 'gameover'
    this.#score.textContent = score.toLocaleString()
    this.#render()
    this.againButton.focus({ preventScroll: true })
  }

  /**
   * Hide everything
   */
  hide (): void {
    this.#mode = 'hidden'
    this.#render()
  }

  /**
   * Show or hide the list of emoji on the start screen
   * @param choosing True to show it
   */
  setChoosing (choosing: boolean): void {
    this.#choose.hidden = !choosing
  }

  /**
   * Mark the chosen emoji in the list
   * @param id Chosen fighter
   */
  renderFighter (id: FighterId): void {
    this.pickerButtons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.fighter === id))
    })
  }

  /**
   * Show the panel for the current mode
   */
  #render (): void {
    this.host.dataset.mode = this.#mode
    this.#start.hidden = this.#mode !== 'start'
    this.#over.hidden = this.#mode !== 'gameover'
  }
}

/**
 * Create an element with a class
 * @param tag Tag name
 * @param className Class name
 * @returns Element
 */
function element (tag: 'div' | 'p' | 'section', className: string): HTMLElement {
  const node = document.createElement(tag)
  node.className = className
  return node
}

/**
 * Create an element with text
 * @param tag Tag name
 * @param text Text
 * @returns Element
 */
function textElement (tag: 'span', text: string): HTMLElement {
  const node = document.createElement(tag)
  node.textContent = text
  return node
}

/**
 * Create a key cap
 * @param key Key name
 * @param className Class name
 * @returns Element
 */
function keyElement (key: string, className = ''): HTMLElement {
  const node = document.createElement('kbd')
  node.textContent = key
  if (className) {
    node.className = className
  }
  return node
}

/**
 * Create a key cap with what the key does
 * @param key Key name
 * @param label What it does
 * @returns Element
 */
function keyHint (key: string, label: string): HTMLElement {
  const node = document.createElement('span')
  node.append(keyElement(key), ` ${label}`)
  return node
}

/**
 * Create a button
 * @param label Label
 * @param name Name used by tests and styles
 * @returns Button
 */
function buttonElement (label: string, name: string): HTMLButtonElement {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = label
  button.dataset.name = name
  return button
}

export default CenterScreen
