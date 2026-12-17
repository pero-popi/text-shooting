import { afterEach, describe, expect, test, vi } from 'vitest'
import Sound, { SOUND_NAMES } from './sound'

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

/**
 * Place the <audio> elements like the content script does
 */
function placeAudios (): Map<string, HTMLAudioElement> {
  const audios = new Map<string, HTMLAudioElement>()
  for (const name of SOUND_NAMES) {
    const audio = document.createElement('audio')
    audio.id = `text-shooting-${name}`
    audio.play = vi.fn(() => Promise.resolve())
    audio.pause = vi.fn()
    document.body.appendChild(audio)
    audios.set(name, audio)
  }
  return audios
}

describe('Sound', () => {
  test('plays the audio element that matches the name', () => {
    const audios = placeAudios()
    const sound = new Sound()
    sound.play('damage2')
    expect(audios.get('damage2')!.play).toHaveBeenCalledTimes(1)
    expect(audios.get('damage1')!.play).not.toHaveBeenCalled()
  })

  test('restarts the sound from the beginning', () => {
    const audios = placeAudios()
    const sound = new Sound()
    const shot = audios.get('shot')!
    shot.currentTime = 1.5
    sound.play('shot')
    expect(shot.pause).toHaveBeenCalled()
    expect(shot.currentTime).toBe(0)
  })

  test('does nothing when the audio element is missing', () => {
    const sound = new Sound()
    expect(() => sound.play('start')).not.toThrow()
  })
})
