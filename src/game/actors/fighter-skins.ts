/**
 * Emoji the player can choose for the fighter. They are shown as they are,
 * without turning them to face one way. nameKey is the text read out for
 * each one.
 */
export const FIGHTER_SKINS = [
  { id: 'airplane', emoji: '✈️', nameKey: 'fighterAirplane' },
  { id: 'rocket', emoji: '🚀', nameKey: 'fighterRocket' },
  { id: 'ufo', emoji: '🛸', nameKey: 'fighterUfo' },
  { id: 'smallAirplane', emoji: '🛩️', nameKey: 'fighterSmallAirplane' },
  { id: 'helicopter', emoji: '🚁', nameKey: 'fighterHelicopter' },
  { id: 'dragon', emoji: '🐉', nameKey: 'fighterDragon' },
  { id: 'eagle', emoji: '🦅', nameKey: 'fighterEagle' },
  { id: 'fish', emoji: '🐟', nameKey: 'fighterFish' }
] as const

export type FighterSkin = typeof FIGHTER_SKINS[number]

export type FighterId = FighterSkin['id']

/**
 * The fighter used until the player chooses one
 */
export const DEFAULT_FIGHTER: FighterId = 'airplane'

/**
 * Whether a value is the id of one of the skins
 * @param value Any value, such as one read from storage
 * @returns True if it is a FighterId
 */
export function isFighterId (value: unknown): value is FighterId {
  return FIGHTER_SKINS.some((skin) => skin.id === value)
}

/**
 * The skin with the given id
 * @param id FighterId
 * @returns FighterSkin
 */
export function fighterSkin (id: FighterId): FighterSkin {
  return FIGHTER_SKINS.find((skin) => skin.id === id)!
}
