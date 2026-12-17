import { describe, expect, test, vi } from 'vitest'
import Sound, { SOUND_FILES } from './sound'

/**
 * Create a Sound whose audio objects are recorded
 */
function createSound () {
  const audios = new Map<string, HTMLAudioElement>()
  const sound = new Sound(
    (file) => `chrome-extension://test${file}`,
    (src) => {
      const audio = document.createElement('audio')
      audio.src = src
      audio.play = vi.fn(() => Promise.resolve())
      audio.pause = vi.fn()
      audios.set(src, audio)
      return audio
    }
  )
  const audio = (file: string) => audios.get(`chrome-extension://test${file}`)!
  return { sound, audio, audios }
}

describe('Sound', () => {
  test('creates one audio for each sound effect, without placing it on the page', () => {
    const { audios } = createSound()
    expect(audios.size).toBe(Object.keys(SOUND_FILES).length)
    expect(document.querySelectorAll('audio')).toHaveLength(0)
  })

  test('is off at first, and plays nothing', () => {
    const { sound, audios } = createSound()
    expect(sound.enabled).toBe(false)
    sound.play('start')
    sound.play('shot')
    audios.forEach((audio) => expect(audio.play).not.toHaveBeenCalled())
  })

  test('turning it off stops every sound, and nothing plays after that', () => {
    const { sound, audio, audios } = createSound()
    sound.setEnabled(true)
    sound.play('shot')
    sound.setEnabled(false)
    expect(sound.enabled).toBe(false)
    audios.forEach((audio) => expect(audio.pause).toHaveBeenCalled())
    sound.play('shot')
    expect(audio('/sounds/beam.mp3').play).toHaveBeenCalledTimes(1)
  })

  test('plays the audio that matches the name when on', () => {
    const { sound, audio } = createSound()
    sound.setEnabled(true)
    expect(sound.enabled).toBe(true)
    sound.play('shot')
    expect(audio('/sounds/beam.mp3').play).toHaveBeenCalledTimes(1)
    expect(audio('/sounds/damage1.mp3').play).not.toHaveBeenCalled()
  })

  test('restarts the sound from the beginning', () => {
    const { sound, audio } = createSound()
    const damage = audio('/sounds/damage2.mp3')
    damage.currentTime = 1.5
    sound.setEnabled(true)
    sound.play('damage2')
    expect(damage.pause).toHaveBeenCalled()
    expect(damage.currentTime).toBe(0)
  })

  test('dispose() stops every sound', () => {
    const { sound, audios } = createSound()
    sound.dispose()
    audios.forEach((audio) => expect(audio.pause).toHaveBeenCalled())
  })
})
