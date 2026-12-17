/**
 * Status
 * @public
 */
class Status {
  /**
   * Life
   */
  static life = 10

  /**
   * Score
   */
  static score = 10

  /**
   * Number of bombs
   */
  static bomber = 3

  /**
   * Target element
   */
  #node: HTMLElement

  /**
   * @constructor
   */
  constructor () {
    this.#node = document.createElement('status')
    const score = document.createElement('score')
    const point = document.createElement('point')
    const div1 = document.createElement('div')
    point.appendChild(div1)
    const start = document.createElement('start')
    const div2 = document.createElement('div')
    div2.innerHTML = '▶'
    start.appendChild(div2)
    const reset = document.createElement('reset')
    const div3 = document.createElement('div')
    div3.innerHTML = '■'
    const div4 = document.createElement('div')
    reset.appendChild(div3)
    score.appendChild(point)
    div4.appendChild(start)
    div4.appendChild(reset)
    score.appendChild(div4)
    const life = document.createElement('life')
    life.appendChild(document.createElement('div'))
    const bomber = document.createElement('bomber')
    bomber.appendChild(document.createElement('div'))
    this.#node.appendChild(life)
    this.#node.appendChild(score)
    this.#node.appendChild(bomber)
  }

  /**
   * Create
   */
  create (): void {
    document.body.appendChild(this.#node)
  }

  /**
   * Show
   */
  show (): void {
    this.#node.querySelector('status point div')!.innerHTML = 'SCORE &nbsp;<span>0</span>'
    this.#node.classList.add('is-show')
  }

  /**
   * Hide
   */
  hide (): void {
    this.#node.classList.remove('is-show')
  }
}

export default Status
