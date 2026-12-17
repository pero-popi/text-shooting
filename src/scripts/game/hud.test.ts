import { afterEach, describe, expect, test } from 'vitest'
import Hud from './hud'
import { createInitialState, startGame } from './state'

const start = () => startGame(createInitialState())

afterEach(() => {
  document.body.innerHTML = ''
})

describe('Hud', () => {
  test('keeps the element structure that style.css expects', () => {
    const hud = new Hud()
    hud.create()
    expect(document.querySelector('status > life > div')).not.toBeNull()
    expect(document.querySelector('status > score > point > div')).not.toBeNull()
    expect(document.querySelector('status > score > div > start > div')!.innerHTML).toBe('▶')
    expect(document.querySelector('status > score > div > reset > div')!.innerHTML).toBe('■')
    expect(document.querySelector('status > bomber > div')).not.toBeNull()
  })

  test('is hidden until shown, and shows SCORE 0', () => {
    const hud = new Hud()
    hud.create()
    expect(hud.node.classList.contains('is-show')).toBe(false)
    hud.show(start())
    expect(hud.node.classList.contains('is-show')).toBe(true)
    expect(hud.node.querySelector('point div')!.textContent).toBe('SCORE \u00a00')
  })

  test('shows the score with thousands separators', () => {
    const hud = new Hud()
    hud.show(start())
    hud.setScore(1234)
    expect(hud.node.querySelector('point span')!.textContent).toBe('1,234')
  })

  test('stops updating very large scores', () => {
    const hud = new Hud()
    hud.show(start())
    hud.setScore(5)
    hud.setScore(99999999999)
    expect(hud.node.querySelector('point span')!.textContent).toBe('5')
  })

  test('shows life with an is-<life> class', () => {
    const hud = new Hud()
    hud.changeLife(10, 9)
    expect(hud.node.classList.contains('is-9')).toBe(true)
    hud.changeLife(9, 8)
    expect(hud.node.classList.contains('is-9')).toBe(false)
    expect(hud.node.classList.contains('is-8')).toBe(true)
  })

  test('hide() clears the life display', () => {
    const hud = new Hud()
    hud.show(start())
    hud.changeLife(10, 3)
    hud.hide()
    expect(hud.node.className).toBe('')
  })

  test('shows one 💥 per bomb', () => {
    const hud = new Hud()
    hud.setBombs(3)
    expect(hud.node.querySelectorAll('bomber > div > div')).toHaveLength(3)
    hud.setBombs(0)
    expect(hud.node.querySelectorAll('bomber > div > div')).toHaveLength(0)
  })

  test('show() shows 3 bombs and adds no life class, like v1.0.0', () => {
    const hud = new Hud()
    hud.show(start())
    expect(hud.node.querySelectorAll('bomber > div > div')).toHaveLength(3)
    expect(hud.node.className).toBe('is-show')
  })

  test('render() updates only what changed', () => {
    const hud = new Hud()
    const state = start()
    hud.show(state)
    hud.render({ ...state, score: 12, life: 9, bombs: 2 })
    expect(hud.node.querySelector('point span')!.textContent).toBe('12')
    expect(hud.node.className).toBe('is-show is-9')
    expect(hud.node.querySelectorAll('bomber > div > div')).toHaveLength(2)
    hud.render({ ...state, score: 12, life: 10, bombs: 2 })
    expect(hud.node.className).toBe('is-show is-10')
  })

  test('remove() takes the HUD off the page', () => {
    const hud = new Hud()
    hud.create()
    hud.remove()
    expect(document.querySelector('status')).toBeNull()
  })
})
