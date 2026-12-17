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
