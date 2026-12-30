import { afterEach, describe, expect, test } from 'vitest'
import { Stage, type CharBox, type Measure } from './stage'
import { GAME_TAGS, TAGS } from '../ui/tags'

afterEach(() => {
  document.body.innerHTML = ''
})

/**
 * Measure that places every character at the given box
 */
function fixedMeasure (box: CharBox | ((node: HTMLElement) => CharBox), viewportHeight = 800): Measure {
  return {
    char: typeof box === 'function' ? box : () => box,
    viewportHeight: () => viewportHeight
  }
}

const visible: CharBox = { top: 10, bottom: 30, width: 10, height: 20 }

const chars = () => Array.from(document.querySelectorAll('ts-char')).map((node) => node.textContent)

describe('splitting text', () => {
  test('every non-space character becomes its own enemy', () => {
    document.body.innerHTML = '<p>Hello World</p>'
    new Stage().create()
    expect(chars()).toEqual(['H', 'e', 'l', 'l', 'o', 'W', 'o', 'r', 'l', 'd'])
  })

  test('spaces are kept as text, not enemies', () => {
    document.body.innerHTML = '<p>a b</p>'
    new Stage().create()
    expect(document.querySelector('p')!.textContent).toBe('a b')
  })

  test('Japanese text is split one character at a time', () => {
    document.body.innerHTML = '<p>文字です</p>'
    new Stage().create()
    expect(chars()).toEqual(['文', '字', 'で', 'す'])
  })

  test.each(['script', 'style', 'textarea', 'select', 'object', 'map', 'canvas', 'video', 'audio', 'iframe'])(
    'text inside <%s> is not split',
    (tag) => {
      document.body.innerHTML = `<div><${tag}>abc</${tag}></div><p>x</p>`
      new Stage().create()
      expect(chars()).toEqual(['x'])
    }
  )

  test('input values are not split', () => {
    document.body.innerHTML = '<input value="abc"><p>x</p>'
    new Stage().create()
    expect(chars()).toEqual(['x'])
    expect(document.querySelector('input')!.value).toBe('abc')
  })

  // ts-char itself is left out: chars() would count the element under test
  test.each(GAME_TAGS.filter((tag) => tag !== TAGS.char))(
    'text inside the game element <%s> is not split',
    (tag) => {
      document.body.innerHTML = `<${tag}>abc</${tag}>`
      new Stage().create()
      expect(chars()).toEqual([])
    }
  )

  test('splitting twice does not split characters again', () => {
    document.body.innerHTML = '<p>ab</p>'
    const stage = new Stage()
    stage.create()
    stage.create()
    expect(chars()).toEqual(['a', 'b'])
    expect(document.querySelectorAll('ts-char ts-char')).toHaveLength(0)
  })
})

describe('targets', () => {
  test('characters fully inside the viewport with a size are targets', () => {
    document.body.innerHTML = '<p>ab</p>'
    const stage = new Stage(document.body, fixedMeasure(visible))
    stage.setTarget()
    expect(stage.targets().map((node) => node.textContent)).toEqual(['a', 'b'])
  })

  test('characters above, below or partly outside the viewport are not targets', () => {
    document.body.innerHTML = '<p>abc</p>'
    const boxes: Record<string, CharBox> = {
      a: { top: -5, bottom: 15, width: 10, height: 20 },
      b: { top: 790, bottom: 810, width: 10, height: 20 },
      c: visible
    }
    const stage = new Stage(document.body, fixedMeasure((node) => boxes[node.textContent!]!))
    stage.setTarget()
    expect(stage.targets().map((node) => node.textContent)).toEqual(['c'])
  })

  test('characters without a size are not targets', () => {
    document.body.innerHTML = '<p>a</p>'
    const stage = new Stage(document.body, fixedMeasure({ ...visible, width: 0 }))
    stage.setTarget()
    expect(stage.targets()).toEqual([])
  })

  test('destroyed characters are not targets', () => {
    document.body.innerHTML = '<p>ab</p>'
    const stage = new Stage(document.body, fixedMeasure(visible))
    stage.create()
    document.querySelector('ts-char')!.classList.add('ts-hide')
    stage.setTarget()
    expect(stage.targets().map((node) => node.textContent)).toEqual(['b'])
  })

  test('destroy() hides a character and takes it off the targets', () => {
    document.body.innerHTML = '<p>ab</p>'
    const stage = new Stage(document.body, fixedMeasure(visible))
    stage.setTarget()
    const [a, b] = stage.targets()
    stage.destroy(a!)
    expect(a!.classList.contains('ts-hide')).toBe(true)
    expect(a!.dataset.target).toBe('false')
    expect(stage.targets()).toEqual([b])
  })

  test('setTarget also splits text that appeared after the game started', () => {
    document.body.innerHTML = '<p>a</p>'
    const stage = new Stage(document.body, fixedMeasure(visible))
    stage.create()
    document.body.insertAdjacentHTML('beforeend', '<p>b</p>')
    stage.setTarget()
    expect(stage.targets().map((node) => node.textContent)).toEqual(['a', 'b'])
  })
})

describe('restoring text', () => {
  test('the text and elements come back after remove()', () => {
    document.body.innerHTML = '<p>Hello <b>World</b></p>'
    const stage = new Stage()
    stage.create()
    document.querySelector('ts-char')!.classList.add('ts-hide')
    stage.remove()
    expect(document.body.innerHTML).toBe('<p>Hello <b>World</b></p>')
  })

  test('destroyed characters are shown again', () => {
    document.body.innerHTML = '<p>ab</p>'
    const stage = new Stage()
    stage.create()
    document.querySelectorAll('ts-char').forEach((node) => node.classList.add('ts-hide'))
    stage.remove()
    expect(document.querySelector('p')!.textContent).toBe('ab')
    expect(document.querySelectorAll('ts-char, ts-wrap')).toHaveLength(0)
  })
})

describe('keeping the text exactly as it was', () => {
  const p = () => document.querySelector('pre, p')!

  test('newlines and tabs in <pre> stay as they are during play and after reset', () => {
    document.body.innerHTML = '<pre>if (a) {\n\treturn  b\n}</pre>'
    const stage = new Stage()
    stage.create()
    expect(chars()).toEqual(['i', 'f', '(', 'a', ')', '{', 'r', 'e', 't', 'u', 'r', 'n', 'b', '}'])
    expect(p().textContent).toBe('if (a) {\n\treturn  b\n}')
    stage.remove()
    expect(document.body.innerHTML).toBe('<pre>if (a) {\n\treturn  b\n}</pre>')
  })

  test('non-breaking spaces stay as they are during play and after reset', () => {
    document.body.innerHTML = '<p>x&nbsp;&nbsp;y</p>'
    const stage = new Stage()
    stage.create()
    expect(chars()).toEqual(['x', 'y'])
    expect(p().textContent).toBe('x\u00a0\u00a0y')
    stage.remove()
    expect(document.body.innerHTML).toBe('<p>x&nbsp;&nbsp;y</p>')
  })

  test('< and & become enemies without losing any characters', () => {
    document.body.innerHTML = '<p>a&lt;b &amp; c&lt;/p&gt;d</p>'
    const stage = new Stage()
    stage.create()
    expect(chars()).toEqual(['a', '<', 'b', '&', 'c', '<', '/', 'p', '>', 'd'])
    expect(document.querySelectorAll('ts-char ts-char')).toHaveLength(0)
    expect(p().textContent).toBe('a<b & c</p>d')
    stage.remove()
    expect(document.body.innerHTML).toBe('<p>a&lt;b &amp; c&lt;/p&gt;d</p>')
  })

  test('each emoji and combined character is a single enemy', () => {
    document.body.innerHTML = '<p>😀👨‍👩‍👧🇯🇵👍🏽か\u3099z</p>'
    const stage = new Stage()
    stage.create()
    expect(chars()).toEqual(['😀', '👨‍👩‍👧', '🇯🇵', '👍🏽', 'か\u3099', 'z'])
    stage.remove()
    expect(p().textContent).toBe('😀👨‍👩‍👧🇯🇵👍🏽か\u3099z')
  })

  test('reset puts back the very same text nodes', () => {
    document.body.innerHTML = '<p>ab <b>cd</b></p>'
    const before = [p().firstChild, p().querySelector('b')!.firstChild]
    const stage = new Stage()
    stage.create()
    document.querySelector('ts-char')!.classList.add('ts-hide')
    stage.remove()
    expect([p().firstChild, p().querySelector('b')!.firstChild]).toEqual(before)
    expect(before.every((node, i) => node === [p().firstChild, p().querySelector('b')!.firstChild][i])).toBe(true)
    expect(p().childNodes).toHaveLength(2)
  })

  test('a <wrap> the stage did not make is also turned back into text', () => {
    document.body.innerHTML = '<p>ab</p>'
    const stage = new Stage()
    stage.create()
    // The page copies the split text, for example by re-rendering it
    p().innerHTML += '<span></span>' + p().innerHTML
    stage.remove()
    expect(document.querySelectorAll('ts-wrap, ts-char')).toHaveLength(0)
    expect(p().innerHTML).toBe('ab<span></span>ab')
  })
})

describe('the kept target list', () => {
  /**
   * What v1.1.0 returned: a search of the page
   */
  const searched = () => Array.from(document.querySelectorAll<HTMLElement>('ts-char[data-target="true"]'))

  test('gives the same characters in the same order as searching the page', () => {
    document.body.innerHTML = '<p>abc<b>def</b></p><p>ghi</p>'
    const stage = new Stage(document.body, fixedMeasure(visible))
    stage.setTarget()
    expect(stage.targets()).toEqual(searched())
    expect(stage.targets()).toHaveLength(9)
  })

  test('stays the same as searching after shots and bombs destroy characters', () => {
    document.body.innerHTML = '<p>abcdefgh</p>'
    const stage = new Stage(document.body, fixedMeasure(visible))
    stage.setTarget()
    const chars = document.querySelectorAll<HTMLElement>('ts-char')
    for (const index of [1, 4, 6]) {
      chars[index]!.classList.add('ts-hide')
      chars[index]!.dataset.target = 'false'
    }
    expect(stage.targets()).toEqual(searched())
    expect(stage.targets().map((node) => node.textContent)).toEqual(['a', 'c', 'd', 'f', 'h'])
  })

  test('drops characters the page has removed, like searching does', () => {
    document.body.innerHTML = '<p>ab</p><div id="spa">cd</div>'
    const stage = new Stage(document.body, fixedMeasure(visible))
    stage.setTarget()
    document.getElementById('spa')!.remove()
    expect(stage.targets()).toEqual(searched())
    expect(stage.targets().map((node) => node.textContent)).toEqual(['a', 'b'])
  })

  test('is empty after the text is put back', () => {
    document.body.innerHTML = '<p>ab</p>'
    const stage = new Stage(document.body, fixedMeasure(visible))
    stage.setTarget()
    stage.remove()
    expect(stage.targets()).toEqual([])
  })
})
