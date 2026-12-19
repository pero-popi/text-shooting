/**
 * Emoji the player can choose for the fighter. They are shown as they are,
 * without turning them to face one way. shot is what the fighter's shots
 * look like (also never turned), and shotX moves where they start, in px to
 * the right, for an emoji drawn off its centre (the helicopter's body sits
 * left of its tail). nameKey is the text read out for each one.
 */
export const FIGHTER_SKINS = [
  { id: 'airplane', emoji: '✈️', shot: '●', shotX: 0, nameKey: 'fighterAirplane' },
  { id: 'rocket', emoji: '🚀', shot: '⭐', shotX: 0, nameKey: 'fighterRocket' },
  { id: 'ufo', emoji: '🛸', shot: '💫', shotX: 0, nameKey: 'fighterUfo' },
  { id: 'smallAirplane', emoji: '🛩️', shot: '🔸', shotX: 0, nameKey: 'fighterSmallAirplane' },
  { id: 'helicopter', emoji: '🚁', shot: '🌪️', shotX: -5, nameKey: 'fighterHelicopter' },
  { id: 'dragon', emoji: '🐉', shot: '🔥', shotX: 0, nameKey: 'fighterDragon' },
  { id: 'eagle', emoji: '🦅', shot: '🪶', shotX: 0, nameKey: 'fighterEagle' },
  { id: 'fish', emoji: '🐟', shot: '🫧', shotX: 0, nameKey: 'fighterFish' }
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
