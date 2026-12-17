import { beforeEach, describe, expect, test, vi } from 'vitest'
import { fakeBrowser } from 'wxt/testing/fake-browser'
import { FIGHTER_KEY, loadFighter, loadSoundEnabled, saveFighter, saveSoundEnabled, SOUND_KEY } from './settings'

beforeEach(() => {
  fakeBrowser.reset()
})

describe('the sound setting', () => {
  test('is off when nothing has been saved', async () => {
    expect(await loadSoundEnabled()).toBe(false)
  })

  test('reads back what was saved', async () => {
    await saveSoundEnabled(true)
    expect(await loadSoundEnabled()).toBe(true)
    await saveSoundEnabled(false)
    expect(await loadSoundEnabled()).toBe(false)
  })

  test.each([1, 'true', null, {}])('treats the stored value %j as off', async (value) => {
    await fakeBrowser.storage.local.set({ [SOUND_KEY]: value })
    expect(await loadSoundEnabled()).toBe(false)
  })

  test('is off when the storage cannot be read', async () => {
    vi.spyOn(fakeBrowser.storage.local, 'get').mockRejectedValueOnce(new Error('broken'))
    expect(await loadSoundEnabled()).toBe(false)
  })

  test('a failed save is not thrown', async () => {
    vi.spyOn(fakeBrowser.storage.local, 'set').mockRejectedValueOnce(new Error('full'))
    await expect(saveSoundEnabled(true)).resolves.toBeUndefined()
  })
})

describe('the chosen fighter', () => {
  test('is undefined when the player has never chosen', async () => {
    expect(await loadFighter()).toBeUndefined()
  })

  test('reads back what was saved', async () => {
    await saveFighter('dragon')
    expect(await loadFighter()).toBe('dragon')
  })

  test.each(['submarine', 1, {}])('treats the stored value %j as the airplane', async (value) => {
    await fakeBrowser.storage.local.set({ [FIGHTER_KEY]: value })
    expect(await loadFighter()).toBe('airplane')
  })

  test('is the airplane when the storage cannot be read', async () => {
    vi.spyOn(fakeBrowser.storage.local, 'get').mockRejectedValueOnce(new Error('broken'))
    expect(await loadFighter()).toBe('airplane')
  })

  test('a failed save is not thrown', async () => {
    vi.spyOn(fakeBrowser.storage.local, 'set').mockRejectedValueOnce(new Error('full'))
    await expect(saveFighter('ufo')).resolves.toBeUndefined()
  })
})
