/**
 * Names of the sound effects. Each one matches an <audio> element with the
 * ID `text-shooting-<name>` that the content script places on the page.
 */
export const SOUND_NAMES = ['shot', 'damage1', 'damage2', 'bom', 'item', 'start', 'dead'] as const
export type SoundName = typeof SOUND_NAMES[number]

/**
 * Plays the game's sound effects
 * @public
 */
class Sound {
  /**
   * Audio elements by name
   */
  #audios = new Map<SoundName, HTMLAudioElement>()

  /**
   * Collect the <audio> elements once
   * @param root Document that holds the audio elements
   */
  constructor (root: Document = document) {
    for (const name of SOUND_NAMES) {
      const audio = root.getElementById(`text-shooting-${name}`)
      if (audio instanceof HTMLAudioElement) {
        this.#audios.set(name, audio)
      }
    }
  }

  /**
   * Play a sound from the start, even if it is already playing
   * @param name Sound name
   */
  play (name: SoundName): void {
    const audio = this.#audios.get(name)
    if (!audio) {
      return
    }
    audio.pause()
    audio.currentTime = 0
    audio.play()
  }
}

export default Sound
