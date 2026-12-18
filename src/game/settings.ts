import { DEFAULT_FIGHTER, isFighterId, type FighterId } from './actors/fighter-skins'

/**
 * Key of the sound setting in storage.local
 */
export const SOUND_KEY = 'soundEnabled'

/**
 * Read whether the player turned sound effects on. Sound is off unless
 * the stored value is exactly true, so anything unexpected, including a
 * failed read, keeps the game quiet.
 * @returns True if sound effects should play
 */
export async function loadSoundEnabled (): Promise<boolean> {
  try {
    const stored = await browser.storage.local.get(SOUND_KEY)
    return stored[SOUND_KEY] === true
  } catch {
    return false
  }
}

/**
 * Remember whether sound effects are on, for the next game in any tab.
 * A failed save is ignored: the setting still applies in this tab.
 * @param enabled True if sound effects play
 */
export async function saveSoundEnabled (enabled: boolean): Promise<void> {
  try {
    await browser.storage.local.set({ [SOUND_KEY]: enabled })
  } catch {
    // The next game starts with the previous setting
  }
}

/**
 * Key of the chosen fighter in storage.local
 */
export const FIGHTER_KEY = 'fighter'

/**
 * Read the fighter the player chose.
 * @returns The chosen fighter; undefined if the player has never chosen
 * one; the default if the stored value is not a fighter or cannot be read
 */
export async function loadFighter (): Promise<FighterId | undefined> {
  try {
    const stored = await browser.storage.local.get(FIGHTER_KEY)
    const value: unknown = stored[FIGHTER_KEY]
    if (value === undefined) {
      return undefined
    }
    return isFighterId(value) ? value : DEFAULT_FIGHTER
  } catch {
    return DEFAULT_FIGHTER
  }
}

/**
 * Remember the chosen fighter, for the next game in any tab.
 * A failed save is ignored: the choice still applies in this tab.
 * @param id Chosen fighter
 */
export async function saveFighter (id: FighterId): Promise<void> {
  try {
    await browser.storage.local.set({ [FIGHTER_KEY]: id })
  } catch {
    // The next game starts with the previous choice
  }
}

/**
 * Where the player's settings are read from and saved to. The game is given
 * one, so tests can pass a store of their own.
 */
export type SettingsStore = {
  loadSoundEnabled: () => Promise<boolean>
  saveSoundEnabled: (enabled: boolean) => Promise<void>
  loadFighter: () => Promise<FighterId | undefined>
  saveFighter: (id: FighterId) => Promise<void>
}

/**
 * The settings kept in the browser (storage.local), shared by every tab
 */
export const browserSettings: SettingsStore = {
  loadSoundEnabled,
  saveSoundEnabled,
  loadFighter,
  saveFighter
}
