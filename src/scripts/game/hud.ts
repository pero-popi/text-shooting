import { RULES, type GameState } from './state'

/**
 * Heads-up display: score, life, bombs and the start / reset buttons.
 * The element structure and class names are what style.css expects.
 * @public
 */
class Hud {
  /**
   * Root element (<status>)
   */
  #node: HTMLElement

  /**
   * Holder of the score text
   */
  #point: HTMLDivElement

  /**
   * Holder of the bomb icons
   */
  #bomber: HTMLDivElement

  /**
   * Life currently shown, and score and bombs last rendered
   */
  #shown = { life: RULES.initialLife as number, score: 0, bombs: -1 }

  /**
   * Start button
   */
  readonly startButton: HTMLDivElement

  /**
   * Reset button
   */
  readonly resetButton: HTMLDivElement

  /**
   * @constructor
   */
  constructor () {
    this.#node = document.createElement('status')
    const score = document.createElement('score')
    const point = document.createElement('point')
    this.#point = document.createElement('div')
    point.appendChild(this.#point)
    const start = document.createElement('start')
    this.startButton = document.createElement('div')
    this.startButton.innerHTML = '▶'
    start.appendChild(this.startButton)
    const reset = document.createElement('reset')
    this.resetButton = document.createElement('div')
    this.resetButton.innerHTML = '■'
    const buttons = document.createElement('div')
    reset.appendChild(this.resetButton)
    score.appendChild(point)
    buttons.appendChild(start)
    buttons.appendChild(reset)
    score.appendChild(buttons)
    const life = document.createElement('life')
    life.appendChild(document.createElement('div'))
    const bomber = document.createElement('bomber')
    this.#bomber = document.createElement('div')
    bomber.appendChild(this.#bomber)
    this.#node.appendChild(life)
    this.#node.appendChild(score)
    this.#node.appendChild(bomber)
  }

  /**
   * Root element
   */
  get node (): HTMLElement {
    return this.#node
  }

  /**
   * Put the HUD on the page (hidden until show())
   */
  create (): void {
    document.body.appendChild(this.#node)
  }

  /**
   * Take the HUD off the page
   */
  remove (): void {
    this.#node.remove()
  }

  /**
   * Show the HUD for a new game. Like v1.0.0, no is-<life> class is added
   * until life changes.
   * @param state State at the start of the game
   */
  show (state: GameState): void {
    this.#point.innerHTML = 'SCORE &nbsp;<span>0</span>'
    this.#shown = { life: state.life, score: 0, bombs: -1 }
    this.render(state)
    this.#node.classList.add('is-show')
  }

  /**
   * Update the display to match the state
   * @param state Game state
   */
  render (state: GameState): void {
    if (state.score !== this.#shown.score) {
      this.setScore(state.score)
      this.#shown.score = state.score
    }
    if (state.life !== this.#shown.life) {
      this.changeLife(this.#shown.life, state.life)
      this.#shown.life = state.life
    }
    if (state.bombs !== this.#shown.bombs) {
      this.setBombs(state.bombs)
      this.#shown.bombs = state.bombs
    }
  }

  /**
   * Hide the HUD and clear the life display
   */
  hide (): void {
    this.#node.classList.remove('is-show')
    for (let life = 0; life <= RULES.maxLife; life++) {
      this.#node.classList.remove(`is-${life}`)
    }
  }

  /**
   * Show the score. Very large scores stop updating.
   * @param score Score
   */
  setScore (score: number): void {
    if (score >= RULES.scoreDisplayLimit) {
      return
    }
    const span = this.#point.querySelector('span')
    if (span) {
      span.innerHTML = score.toLocaleString()
    }
  }

  /**
   * Show a change of life
   * @param from Life before the change
   * @param to Life after the change
   */
  changeLife (from: number, to: number): void {
    this.#node.classList.remove(`is-${from}`)
    this.#node.classList.add(`is-${to}`)
  }

  /**
   * Show the number of bombs
   * @param bombs Number of bombs
   */
  setBombs (bombs: number): void {
    this.#bomber.innerHTML = '<div>💥</div>'.repeat(Math.max(bombs, 0))
  }
}

export default Hud
