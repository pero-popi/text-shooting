import { afterEach, describe, expect, test, vi } from 'vitest'
import { fakeBrowser } from 'wxt/testing/fake-browser'
import { launch } from './launch'
import { saveFighter, saveSoundEnabled } from './settings'
import Sound, { type SoundName } from './sound'

class SilentSound extends Sound {
  override play (_name: SoundName): void {}
}

afterEach(() => {
  document.documentElement.querySelectorAll('text-shooting-bar').forEach((node) => node.remove())
  document.head.innerHTML = ''
  document.body.innerHTML = ''
  globalThis.textShootingRunning = undefined
  vi.useRealTimers()
})

describe('launch', () => {
  test('places the style sheet and the control bar, waiting to start', () => {
    document.body.innerHTML = '<p>あいう</p>'
    const game = launch({ sound: new SilentSound() })!
    expect(game.state.phase).toBe('idle')
    expect(document.querySelectorAll('link[rel="stylesheet"]')).toHaveLength(1)
    expect(document.querySelector('link')!.href).toMatch(/\/style\.css$/)
    expect(document.querySelectorAll('text-shooting-bar')).toHaveLength(1)
    expect(document.querySelectorAll('char')).toHaveLength(0)
    game.dispose()
  })

  test('launching again in the same tab makes no second game', () => {
    const first = launch({ sound: new SilentSound() })!
    expect(launch({ sound: new SilentSound() })).toBeUndefined()
    expect(document.querySelectorAll('text-shooting-bar')).toHaveLength(1)
    expect(document.querySelectorAll('link')).toHaveLength(1)
    first.dispose()
  })

  test('End removes the style sheet and allows launching again', () => {
    vi.useFakeTimers()
    const game = launch({ sound: new SilentSound() })!
    game.bar.endButton.click()
    expect(document.querySelectorAll('link, text-shooting-bar')).toHaveLength(0)
    expect(game.activeTasks).toBe(0)
    expect(vi.getTimerCount()).toBe(0)
    const again = launch({ sound: new SilentSound() })
    expect(again).toBeDefined()
    again!.dispose()
  })

  test.each([
    ['saved on', true, true, '🔊'],
    ['saved off', false, false, '🔇'],
    ['never saved', undefined, false, '🔇']
  ] as const)('starts with the sound setting %s', async (_label, saved, enabled, icon) => {
    fakeBrowser.reset()
    if (saved !== undefined) await saveSoundEnabled(saved)
    const sound = new SilentSound()
    const game = launch({ sound })!
    await vi.waitFor(() => expect(game.bar.soundButton.textContent).toBe(icon))
    expect(sound.enabled).toBe(enabled)
    game.dispose()
  })

  test('opens the list of emoji for a player who has never chosen one', async () => {
    fakeBrowser.reset()
    const game = launch({ sound: new SilentSound() })!
    await vi.waitFor(() => expect(game.bar.pickerOpen).toBe(true))
    game.dispose()
  })

  test('starts with the saved fighter, with the list closed', async () => {
    fakeBrowser.reset()
    await saveFighter('ufo')
    const game = launch({ sound: new SilentSound() })!
    await vi.waitFor(() => expect(game.bar.fighterButton.textContent).toBe('🛸'))
    expect(game.bar.pickerOpen).toBe(false)
    game.dispose()
  })
})
