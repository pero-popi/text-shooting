/**
 * Sound effects and their files
 */
export const SOUND_FILES = {
  shot: '/sounds/beam.mp3',
  damage1: '/sounds/damage1.mp3',
  damage2: '/sounds/damage2.mp3',
  bom: '/sounds/bom.mp3',
  item: '/sounds/item.mp3',
  start: '/sounds/start.mp3',
  dead: '/sounds/dead.mp3'
} as const

export type SoundName = keyof typeof SOUND_FILES
export type SoundFile = typeof SOUND_FILES[SoundName]

/**
 * Plays the game's sound effects. The audio is kept here and never placed
 * on the page, so there is nothing to remove from the page afterwards.
 * @public
 */
class Sound {
  /**
   * Audio by name
   */
  #audios = new Map<SoundName, HTMLAudioElement>()

  /**
   * Whether sound effects are played
   */
  #enabled = false

  /**
   * Create the audio once
   * @param url Turns a file path into a URL the page can load
   * @param createAudio Creates an audio object
   */
  constructor (
    url: (file: SoundFile) => string = (file) => browser.runtime.getURL(file),
    createAudio: (src: string) => HTMLAudioElement = (src) => new Audio(src)
  ) {
    for (const [name, file] of Object.entries(SOUND_FILES) as [SoundName, SoundFile][]) {
      this.#audios.set(name, createAudio(url(file)))
    }
  }

  /**
   * Whether sound effects are played. Off until the player turns them on.
   */
  get enabled (): boolean {
    return this.#enabled
  }

  /**
   * Turn sound effects on or off. Turning them off stops any sound playing.
   * @param enabled True to play sound effects
   */
  setEnabled (enabled: boolean): void {
    this.#enabled = enabled
    if (!enabled) {
      this.#audios.forEach((audio) => audio.pause())
    }
  }

  /**
   * Play a sound from the start, even if it is already playing
   * @param name Sound name
   */
  play (name: SoundName): void {
    const audio = this.#audios.get(name)
    if (!audio || !this.#enabled) {
      return
    }
    audio.pause()
    audio.currentTime = 0
    audio.play()
  }

  /**
   * Stop every sound
   */
  dispose (): void {
    this.#audios.forEach((audio) => audio.pause())
  }
}

export default Sound
