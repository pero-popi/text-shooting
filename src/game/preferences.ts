import { DEFAULT_FIGHTER, type FighterId } from './actors/fighter-skins'
import type { SettingsStore } from './settings'

/**
 * What Preferences tells the game, so it can update the screen
 */
export type PreferenceChanges = {
  /** The fighter to show changed: chosen now, or the saved one arrived */
  fighter: (id: FighterId) => void
  /** The saved sound setting arrived and applies */
  sound: (enabled: boolean) => void
  /** The player has never chosen a fighter: offer the list on the start screen */
  neverChosen: () => void
}

/**
 * The player's fighter and sound setting. Reads the saved ones, lets a
 * choice the player makes in this tab win over a saved value that arrives
 * later, and saves each choice for the next game.
 * Whether sound is on is kept by Sound; this only decides when it changes.
 */
export class Preferences {
  /**
   * Where the settings are read from and saved to
   */
  #store: SettingsStore

  /**
   * Who is told about changes
   */
  #changes: PreferenceChanges

  /**
   * The fighter's emoji
   */
  #fighterId: FighterId = DEFAULT_FIGHTER

  /**
   * Whether the player has chosen a fighter in this tab
   */
  #fighterChosen = false

  /**
   * Whether the start screen offers the list of fighters (never chosen yet)
   */
  #offerFighters = false

  /**
   * Whether the player has pressed the sound button in this tab
   */
  #soundChosen = false

  /**
   * Whether the game has been cleaned up: saved values arriving after that
   * are ignored
   */
  #closed = false

  /**
   * @param store Where the settings are read from and saved to
   * @param changes Who is told about changes
   */
  constructor (store: SettingsStore, changes: PreferenceChanges) {
    this.#store = store
    this.#changes = changes
  }

  /**
   * Start reading the saved settings. Each one is used when it arrives,
   * unless the player has chosen first or the game was cleaned up.
   */
  load (): void {
    this.#store.loadFighter().then((saved) => {
      if (this.#fighterChosen || this.#closed) {
        return
      }
      if (saved === undefined) {
        this.#offerFighters = true
        this.#changes.neverChosen()
        return
      }
      this.#fighterId = saved
      this.#changes.fighter(saved)
    }).catch(() => {})
    this.#store.loadSoundEnabled().then((enabled) => {
      if (this.#soundChosen || this.#closed) {
        return
      }
      this.#changes.sound(enabled)
    }).catch(() => {})
  }

  /**
   * The fighter's emoji
   */
  get fighterId (): FighterId {
    return this.#fighterId
  }

  /**
   * Whether the start screen should offer the list of fighters
   */
  get offerFighters (): boolean {
    return this.#offerFighters
  }

  /**
   * The player chose a fighter: use it from now on and save it
   * @param id Chosen fighter
   */
  chooseFighter (id: FighterId): void {
    this.#fighterChosen = true
    this.#offerFighters = false
    this.#fighterId = id
    this.#changes.fighter(id)
    this.#store.saveFighter(id).catch(() => {})
  }

  /**
   * The player turned sound on or off: a saved value arriving later is
   * ignored, and the choice is saved
   * @param enabled True if sound effects play
   */
  soundChosen (enabled: boolean): void {
    this.#soundChosen = true
    this.#store.saveSoundEnabled(enabled).catch(() => {})
  }

  /**
   * Ignore saved values that arrive from now on
   */
  close (): void {
    this.#closed = true
  }
}
