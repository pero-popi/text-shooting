/**
 * Names of the elements the game adds to the page. They all start with
 * "ts-" and have a hyphen, so they never match a page's own CSS. style.css
 * uses the same names (checked by a test).
 */
export const TAGS = {
  /** One character of the page's text, which can become an enemy */
  char: 'ts-char',
  /** Holds the characters that one text node was split into */
  wrap: 'ts-wrap',
  fighter: 'ts-fighter',
  fighterShot: 'ts-fighter-shot',
  enemyShot: 'ts-enemy-shot',
  item: 'ts-item',
  /** Control bar at the bottom right */
  bar: 'ts-bar',
  /** Start screen and game over panel in the middle */
  center: 'ts-center'
} as const

/**
 * The game's own elements: their text is never split into enemies
 */
export const GAME_TAGS: readonly string[] = Object.values(TAGS)

/**
 * The game's panels: the fighter hides while the mouse is over them
 */
export const PANEL_TAGS: readonly string[] = [TAGS.bar, TAGS.center]

/**
 * Classes the game puts on the page's <body>
 */
export const BODY_CLASSES = {
  /** While a game is running: hides the mouse cursor */
  playing: 'ts-playing',
  /** While a bomb flashes the screen */
  bombing: 'ts-bombing'
} as const

/**
 * Classes the game puts on its own elements on the page, to show their state
 */
export const STATE_CLASSES = {
  /** Gone from the game: a destroyed character, a used shot, the fighter while hidden */
  hide: 'ts-hide',
  /** A character about to fire at the fighter */
  fire: 'ts-fire',
  /** A shot that is moving */
  active: 'ts-active',
  /** The fighter just after it was hit */
  damage: 'ts-damage',
  /** A fighter shot drawn with an emoji, made smaller to look as large as ● */
  emoji: 'ts-emoji'
} as const
