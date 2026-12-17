/**
 * Size and vertical position of a character on screen
 */
export type CharBox = {
  top: number
  bottom: number
  width: number
  height: number
}

/**
 * How Stage measures characters and the viewport. Tests replace this,
 * because the test DOM does not lay out elements.
 */
export type Measure = {
  char: (node: HTMLElement) => CharBox
  viewportHeight: () => number
}

const domMeasure: Measure = {
  char: (node) => {
    const rect = node.getBoundingClientRect()
    return { top: rect.top, bottom: rect.bottom, width: node.offsetWidth, height: node.offsetHeight }
  },
  viewportHeight: () => window.innerHeight
}

/**
 * Elements whose text never becomes enemies
 */
const EXCLUDED_ELEMENTS = [
  'script',
  'style',
  'iframe',
  'canvas',
  'video',
  'audio',
  'textarea',
  'embed',
  'object',
  'select',
  'area',
  'map',
  'input'
]

/**
 * The game's own elements, which are skipped when splitting
 */
const GAME_ELEMENTS = ['point', 'bomber', 'wrap', 'char', 'item', 'start', 'reset', 'start-text']

/**
 * Turns the page's text into one <char> enemy per character, and back.
 * @public
 */
class Stage {
  /**
   * Root of the page's content
   */
  #root: HTMLElement

  /**
   * How characters are measured
   */
  #measure: Measure

  /**
   * @constructor
   * @param root Root of the page's content
   * @param measure How characters are measured
   */
  constructor (root: HTMLElement = document.body, measure: Measure = domMeasure) {
    this.#root = root
    this.#measure = measure
  }

  /**
   * Split the page's text into characters
   */
  create (): void {
    this.#splitNodes(this.#root.childNodes)
  }

  /**
   * Put the page's text back
   */
  remove (): void {
    this.#root.querySelectorAll('wrap').forEach((wrap) => {
      wrap.innerHTML = wrap.innerHTML.replace(/<char(?: .+?)?>/g, '').replace(/<\/char>/g, '')
    })
    this.#root.querySelectorAll('wrap').forEach((wrap) => {
      const parent = wrap.parentNode
      if (parent) {
        while (wrap.firstChild) {
          parent.insertBefore(wrap.firstChild, wrap)
        }
      }
      wrap.remove()
    })
  }

  /**
   * Split any new text, then mark the characters that are fully on screen
   * vertically, have a size and are not destroyed as targets
   */
  setTarget (): void {
    this.#splitNodes(this.#root.childNodes)
    const viewportHeight = this.#measure.viewportHeight()
    this.#root.querySelectorAll<HTMLElement>('char').forEach((node) => {
      const box = this.#measure.char(node)
      if ((box.top >= 0 && box.bottom <= viewportHeight) && box.width !== 0 &&
      box.height !== 0 && !node.classList.contains('is-hide')) {
        node.dataset.target = 'true'
      } else {
        node.dataset.target = 'false'
      }
    })
  }

  /**
   * Characters that are currently targets
   * @returns Target characters
   */
  targets (): HTMLElement[] {
    return Array.from(this.#root.querySelectorAll<HTMLElement>('char[data-target="true"]'))
  }

  /**
   * Split characters from a node list
   * @param nodes Node list
   */
  #splitNodes (nodes: NodeListOf<ChildNode>): void {
    nodes.forEach((node) => {
      if (node.nodeType !== Node.ELEMENT_NODE) {
        this.#splitNode(node)
      } else if (!GAME_ELEMENTS.includes(node.nodeName.toLowerCase())) {
        this.#splitNode(node)
      }
    })
  }

  /**
   * Split characters from a node
   * @param node Node
   */
  #splitNode (node: ChildNode): void {
    if (EXCLUDED_ELEMENTS.includes(node.nodeName.toLowerCase())) {
      return
    }
    if (node.nodeType === Node.ELEMENT_NODE) {
      this.#splitNodes(node.childNodes)
    } else if (node.nodeType === Node.TEXT_NODE) {
      const text = node.nodeValue ?? ''
      const parent = node.parentNode
      if (parent && !/^\s*$/.test(text)) {
        const newNode = document.createElement('wrap')
        newNode.innerHTML = this.#splitText(text)
        parent.replaceChild(newNode, node)
      }
    }
  }

  /**
   * Wrap each non-space character in a char tag. Every whitespace
   * character becomes a single space.
   * @param str string
   * @returns A string enclosed in char tags
   */
  #splitText (str: string): string {
    const chars = str.split('').map((char) => /^\s*$/.test(char) ? '&nbsp;' : `<char>${char}</char>`).join('')
    return chars.split('&nbsp;').join(' ')
  }
}

export default Stage
