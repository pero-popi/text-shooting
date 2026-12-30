import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { FighterShot, ShotMetrics, type ShotDirection } from './fighter-shot'
import { TargetSnapshot } from '../page/target-snapshot'
import { FIGHTER_SKINS, fighterSkin } from './fighter-skins'

/**
 * Make shots behave like in Chrome: hidden (size 0) until shown, then a
 * 12 x 0 box offset by 1px, moved by their translate transform
 */
function chromeLikeLayout () {
  const reads = vi.fn()
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return this.classList.contains('ts-active') ? 12 : 0
  })
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(0)
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    reads()
    const element = this as HTMLElement
    if (element.localName !== 'ts-fighter-shot') {
      return new DOMRect(0, 0, 0, 0)
    }
    const [, x = 0, y = 0] = (/^translate\((-?[\d.]+)px, (-?[\d.]+)px\)$/.exec(element.style.transform) ?? []).map(Number)
    return new DOMRect(parseFloat(element.style.left) + 1 + x, parseFloat(element.style.top) + y, 12, 0)
  })
  return reads
}

const fighterOrigin = (top = 385, left = 285) => ({ position: { top, left }, size: { width: 30, height: 30 } })

const frame = { width: 800, height: 600, step: 1 }
const AIRPLANE = fighterSkin('airplane')
const emptyTargets = () => new TargetSnapshot([])

beforeEach(() => {
  document.body.innerHTML = ''
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('FighterShot', () => {
  test.each<ShotDirection>(['up', 'down', 'upLeft', 'upRight', 'downLeft', 'downRight'])('flying %s, its box matches getBoundingClientRect every frame', (direction) => {
    chromeLikeLayout()
    const shot = new FighterShot(fighterOrigin(), AIRPLANE, direction, emptyTargets(), new ShotMetrics(), () => {})
    const node = document.querySelector<HTMLElement>('ts-fighter-shot')!
    for (let i = 0; i < 40; i++) {
      shot.update(frame)
      const real = node.getBoundingClientRect()
      expect(shot.rect.left).toBeCloseTo(real.left, 6)
      expect(shot.rect.top).toBeCloseTo(real.top, 6)
      expect(shot.rect.right).toBeCloseTo(real.right, 6)
      expect(shot.rect.bottom).toBeCloseTo(real.bottom, 6)
    }
  })

  test('starts where v1.1.0 put it', () => {
    chromeLikeLayout()
    expect(new FighterShot(fighterOrigin(), AIRPLANE, 'up', emptyTargets(), new ShotMetrics(), () => {})).toBeDefined()
    const node = document.querySelector<HTMLElement>('ts-fighter-shot')!
    // 385 + 30 / 2 - 0 / 2 - 6, 285 + 30 / 2 - 0 / 2 - 6
    expect(node.style.top).toBe('394px')
    expect(node.style.left).toBe('294px')
  })

  test('slanted shots move 1px sideways for every 4px', () => {
    chromeLikeLayout()
    const shot = new FighterShot(fighterOrigin(), AIRPLANE, 'upLeft', emptyTargets(), new ShotMetrics(), () => {})
    const { left, top } = shot.rect
    for (let i = 0; i < 8; i++) shot.update(frame)
    expect(shot.rect.left).toBe(left - 10)
    expect(shot.rect.top).toBe(top - 40)
  })

  test('moves in proportion to the step', () => {
    chromeLikeLayout()
    const shot = new FighterShot(fighterOrigin(), AIRPLANE, 'upRight', emptyTargets(), new ShotMetrics(), () => {})
    const { left, top } = shot.rect
    shot.update({ ...frame, step: 0.5 })
    shot.update({ ...frame, step: 0.5 })
    expect(shot.rect.left).toBe(left + 1.25)
    expect(shot.rect.top).toBe(top - 5)
  })

  test('a fighter between two pixels fires from the whole pixel, as before', () => {
    chromeLikeLayout()
    expect(new FighterShot(fighterOrigin(385.75, -2.5), AIRPLANE, 'up', emptyTargets(), new ShotMetrics(), () => {})).toBeDefined()
    const node = document.querySelector<HTMLElement>('ts-fighter-shot')!
    expect(node.style.top).toBe('394px')
    expect(node.style.left).toBe('7px')
  })

  // The box starts at top 394 and left 295 (style left 294 + 1). Up: 394 - 5n < 0
  // at n = 79. Down: 394 + 5n > 600 at n = 42. Slanted shots rise and fall as fast.
  test.each<[ShotDirection, number]>([['up', 79], ['upLeft', 79], ['down', 42], ['downRight', 42]])('flying %s, it leaves the screen after %i frames', (direction, frames) => {
    chromeLikeLayout()
    const shot = new FighterShot(fighterOrigin(), AIRPLANE, direction, emptyTargets(), new ShotMetrics(), () => {})
    let alive = 0
    while (shot.update(frame)) alive++
    expect(alive + 1).toBe(frames)
  })

  test('reads the layout once per game, never while moving', () => {
    const reads = chromeLikeLayout()
    const metrics = new ShotMetrics()
    const shots = (['up', 'upLeft', 'upRight'] as const).map((direction) => new FighterShot(fighterOrigin(), AIRPLANE, direction, emptyTargets(), metrics, () => {}))
    expect(reads).toHaveBeenCalledTimes(1)
    reads.mockClear()
    for (let i = 0; i < 20; i++) shots.forEach((shot) => shot.update(frame))
    expect(new FighterShot(fighterOrigin(), AIRPLANE, 'down', emptyTargets(), metrics, () => {})).toBeDefined()
    expect(reads).not.toHaveBeenCalled()
  })

  test('reports the target it reaches, and leaves destroying it to the game', () => {
    chromeLikeLayout()
    const enemy = document.body.appendChild(document.createElement('ts-char'))
    enemy.dataset.target = 'true'
    const onDestroy = vi.fn()
    const targets = new TargetSnapshot([enemy], () => ({ left: 290, top: 300, right: 310, bottom: 320 }))
    const shot = new FighterShot(fighterOrigin(), AIRPLANE, 'up', targets, new ShotMetrics(), onDestroy)
    let frames = 0
    while (shot.update(frame)) frames++
    expect(onDestroy).toHaveBeenCalledWith(enemy)
    expect(enemy.classList.contains('ts-hide')).toBe(false)
    // From top 394 at 5px a frame, the 0px-high shot is first strictly inside
    // 300..320 at 394 - 5 * 15 = 319
    expect(frames + 1).toBe(15)
  })

  test.each(FIGHTER_SKINS.map((skin) => [skin.shot, skin] as const))('%s is drawn as an emoji unless it is ●', (glyph, skin) => {
    chromeLikeLayout()
    expect(new FighterShot(fighterOrigin(), skin, 'up', emptyTargets(), new ShotMetrics(), () => {})).toBeDefined()
    const node = document.querySelector('ts-fighter-shot')!
    expect(node.textContent).toBe(glyph)
    expect(node.classList.contains('ts-emoji')).toBe(glyph !== '●')
  })

  test('the helicopter\'s shots start 5px left, under its body', () => {
    chromeLikeLayout()
    const airplane = new FighterShot(fighterOrigin(), AIRPLANE, 'up', emptyTargets(), new ShotMetrics(), () => {})
    const helicopter = new FighterShot(fighterOrigin(), fighterSkin('helicopter'), 'up', emptyTargets(), new ShotMetrics(), () => {})
    expect(helicopter.rect.left).toBe(airplane.rect.left - 5)
    expect(helicopter.rect.top).toBe(airplane.rect.top)
  })
})
