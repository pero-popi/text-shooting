import { afterEach, describe, expect, test } from 'vitest'
import Stage, { type CharBox, type Measure } from './stage'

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

const chars = () => Array.from(document.querySelectorAll('char')).map((node) => node.textContent)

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

  test.each(['point', 'bomber', 'item', 'start', 'reset', 'start-text'])(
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
    expect(document.querySelectorAll('char char')).toHaveLength(0)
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
    document.querySelector('char')!.classList.add('is-hide')
    stage.setTarget()
    expect(stage.targets().map((node) => node.textContent)).toEqual(['b'])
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
    document.querySelector('char')!.classList.add('is-hide')
    stage.remove()
    expect(document.body.innerHTML).toBe('<p>Hello <b>World</b></p>')
  })

  test('destroyed characters are shown again', () => {
    document.body.innerHTML = '<p>ab</p>'
    const stage = new Stage()
    stage.create()
    document.querySelectorAll('char').forEach((node) => node.classList.add('is-hide'))
    stage.remove()
    expect(document.querySelector('p')!.textContent).toBe('ab')
    expect(document.querySelectorAll('char, wrap')).toHaveLength(0)
  })
})
