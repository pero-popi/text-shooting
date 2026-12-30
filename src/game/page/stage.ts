import { GAME_TAGS, STATE_CLASSES, TAGS } from '../ui/tags'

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
 * Splits text into the characters a reader sees (grapheme clusters), so
 * that emoji and combined characters stay whole
 */
const SEGMENTER = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

/**
 * Turns the page's text into one <char> enemy per character, and back.
 */
export class Stage {
  /**
   * Root of the page's content
   */
  #root: HTMLElement

  /**
   * How characters are measured
   */
  #measure: Measure

  /**
   * Characters marked as targets by the last setTarget, in page order
   */
  #targets: HTMLElement[] = []

  /**
   * The text node each <wrap> was made from
   */
  #originals = new WeakMap<Element, Text>()

  /**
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
   * Put the page's text back exactly as it was. Each <wrap> is replaced by
   * the text node it was made from; a <wrap> the stage did not make (for
   * example one the page copied) becomes a text node with the same text.
   */
  remove (): void {
    this.#root.querySelectorAll(TAGS.wrap).forEach((wrap) => {
      wrap.replaceWith(this.#originals.get(wrap) ?? document.createTextNode(wrap.textContent))
    })
    this.#targets = []
  }

  /**
   * Split any new text, then mark the characters that are fully on screen
   * vertically, have a size and are not destroyed as targets
   */
  setTarget (): void {
    this.#splitNodes(this.#root.childNodes)
    const viewportHeight = this.#measure.viewportHeight()
    const targets: HTMLElement[] = []
    this.#root.querySelectorAll<HTMLElement>(TAGS.char).forEach((node) => {
      const box = this.#measure.char(node)
      if ((box.top >= 0 && box.bottom <= viewportHeight) && box.width !== 0 &&
      box.height !== 0 && !node.classList.contains(STATE_CLASSES.hide)) {
        node.dataset.target = 'true'
        targets.push(node)
      } else {
        node.dataset.target = 'false'
      }
    })
    this.#targets = targets
  }

  /**
   * Destroy a character: it disappears and is no longer a target
   * @param node Character
   */
  destroy (node: HTMLElement): void {
    node.classList.add(STATE_CLASSES.hide)
    node.dataset.target = 'false'
  }

  /**
   * Height of the viewport, measured the same way as the characters
   * @returns Height in pixels
   */
  viewportHeight (): number {
    return this.#measure.viewportHeight()
  }

  /**
   * Characters that are currently targets
   * @returns Target characters
   */
  targets (): HTMLElement[] {
    // The same characters, in the same order, as querySelectorAll of
    // char[data-target="true"] would give, without searching the page:
    // destroyed characters are marked data-target="false", and characters
    // the page has removed are no longer connected
    return this.#targets.filter((node) => node.dataset.target === 'true' && node.isConnected)
  }

  /**
   * Split characters from a node list
   * @param nodes Node list
   */
  #splitNodes (nodes: NodeListOf<ChildNode>): void {
    nodes.forEach((node) => {
      if (node.nodeType !== Node.ELEMENT_NODE) {
        this.#splitNode(node)
      } else if (!GAME_TAGS.includes(node.nodeName.toLowerCase())) {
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
        const wrap = this.#splitText(text)
        this.#originals.set(wrap, node as Text)
        parent.replaceChild(wrap, node)
      }
    }
  }

  /**
   * Build a <wrap> that holds one <char> for each character a reader sees,
   * and keeps whitespace as it is
   * @param text Text
   * @returns <wrap> element
   */
  #splitText (text: string): HTMLElement {
    const wrap = document.createElement(TAGS.wrap)
    let spaces = ''
    for (const { segment } of SEGMENTER.segment(text)) {
      if (/^\s+$/.test(segment)) {
        spaces += segment
        continue
      }
      if (spaces) {
        wrap.appendChild(document.createTextNode(spaces))
        spaces = ''
      }
      const char = document.createElement(TAGS.char)
      char.textContent = segment
      wrap.appendChild(char)
    }
    if (spaces) {
      wrap.appendChild(document.createTextNode(spaces))
    }
    return wrap
  }
}
