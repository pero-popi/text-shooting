import { launch } from '../scripts/game/launch'

// Run by the popup's Start button with scripting.executeScript, in the
// extension's isolated world of the current tab only
export default defineUnlistedScript(() => {
  launch()
})
