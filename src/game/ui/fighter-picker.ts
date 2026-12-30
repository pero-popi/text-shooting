import { t } from '@/i18n'
import { FIGHTER_SKINS, type FighterId } from '../actors/fighter-skins'
import { buttonElement, element } from './dom'

/**
 * The list of emoji to choose the fighter from. The control bar and the
 * start screen each have one, with their own styles.
 */
export class FighterPicker {
  /**
   * Element that holds the buttons
   */
  readonly node: HTMLElement = element('div', 'picker')

  /**
   * One button per emoji, in FIGHTER_SKINS order
   */
  readonly buttons: HTMLButtonElement[]

  constructor () {
    this.buttons = FIGHTER_SKINS.map((skin) => {
      const button = buttonElement('pick', skin.emoji)
      button.dataset.fighter = skin.id
      button.setAttribute('aria-label', t(skin.nameKey))
      button.title = t(skin.nameKey)
      return button
    })
    this.node.append(...this.buttons)
  }

  /**
   * Mark the chosen emoji
   * @param id Chosen fighter
   */
  render (id: FighterId): void {
    this.buttons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.fighter === id))
    })
  }
}
