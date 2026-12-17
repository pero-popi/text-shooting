/**
 * Stage
 * @public
 */
class Stage {
  /**
   * Exclude tag list
   */
  #nodeNames: string[] = [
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
   * Create
   */
  create (): void {
    this.#splitNodes(document.body.childNodes)
  }

  /**
   * Remove
   */
  remove (): void {
    document.querySelectorAll('wrap').forEach((wrap) => {
      wrap.innerHTML = wrap.innerHTML.replace(/<char(?: .+?)?>/g, '').replace(/<\/char>/g, '')
    })
    document.querySelectorAll('wrap').forEach((wrap) => {
      while (wrap.firstChild) {
        wrap.parentNode!.insertBefore(wrap.firstChild, wrap)
      }
      wrap.remove()
    })
  }

  /**
   * Set the target
   */
  setTarget (): void {
    this.#splitNodes(document.body.childNodes)
    document.querySelectorAll<HTMLElement>('char').forEach((node) => {
      const rect = node.getBoundingClientRect()
      if ((rect.top >= 0 && rect.bottom <= window.innerHeight) && node.offsetWidth !== 0 &&
      node.offsetHeight !== 0 && !node.classList.contains('is-hide')) {
        node.dataset.target = 'true'
      } else {
        node.dataset.target = 'false'
      }
    })
  }

  /**
   * Split characters from a node list
   * @param nodes Node list
   */
  #splitNodes (nodes: NodeListOf<ChildNode>): void {
    nodes.forEach((node) => {
      const tagName = (node as Partial<Element>).tagName
      if (!tagName) {
        this.#splitNode(node)
      } else if (tagName.toLowerCase() !== 'point' && tagName.toLowerCase() !== 'bomber' &&
      tagName.toLowerCase() !== 'wrap' && tagName.toLowerCase() !== 'char' &&
      tagName.toLowerCase() !== 'item' && tagName.toLowerCase() !== 'start' &&
      tagName.toLowerCase() !== 'reset' && tagName.toLowerCase() !== 'start-text') {
        this.#splitNode(node)
      }
    })
  }

  /**
   * Split characters from a node
   * @param node Node
   */
  #splitNode (node: ChildNode): void {
    if (this.#nodeNames.indexOf(node.nodeName.toLowerCase()) !== -1) {
      return
    }
    if (node.nodeType === 1) {
      this.#splitNodes(node.childNodes)
    } else if (node.nodeType === 3) {
      if (!/^\s*$/.test(node.nodeValue!)) {
        const newNode = document.createElement('wrap')
        newNode.innerHTML = this.#splitText(node.nodeValue!)
        node.parentNode!.replaceChild(newNode, node)
      }
    }
  }

  /**
   * Wrap the string in char tags
   * @param str string
   * @returns A string enclosed in char tags
   */
  #splitText (str: string): string {
    const chars = ((results: string[]) => {
      const strings = str.split('')
      strings.forEach((char) => {
        if (!/^\s*$/.test(char)) {
          results.push(`<char>${char}</char>`)
        } else {
          results.push('&nbsp;')
        }
      })
      return results.join('')
    })([])
    return ((results: string[]) => {
      const strings = chars.split('&nbsp;')
      strings.forEach((char) => {
        results.push(char)
      })
      return results.join(' ')
    })([])
  }
}

export default Stage
