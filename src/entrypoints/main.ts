/**
 *  Load module
 */
import Enemy from '../scripts/modules/enemy'
import Fighter from '../scripts/modules/fighter'
import Stage from '../scripts/modules/stage'
import Status from '../scripts/modules/status'

declare global {
  interface Window {
    /**
     * WordPress emoji settings (present on WordPress sites)
     */
    _wpemojiSettings?: unknown
    /**
     * Twemoji library (present on WordPress sites)
     */
    twemoji?: unknown
  }
}

/**
 * Execution class
 * @public
 */
class Main {
  /**
   * Boolean value of whether the reset was performed
   */
  #isReset = true

  /**
   * Timeout ID
   */
  #timeoutId: ReturnType<typeof setTimeout> | undefined = undefined

  /**
   * Status
   */
  #status!: Status

  /**
   * Stage
   */
  #stage: Stage | undefined

  /**
   * Fighter
   */
  #fighter: Fighter | undefined

  /**
   * Enemy
   */
  #enemy: Enemy | undefined

  /**
   * Reset button
   */
  #reset!: HTMLDivElement

  /**
   * Start button
   */
  #start!: HTMLDivElement

  /**
   * URL
   */
  #url!: string

  /**
   * Mouse X position
   */
  #mouseX = 0

  /**
   * Mouse Y position
   */
  #mouseY = 0

  /**
   * Start sound
   */
  #startSound!: HTMLAudioElement

  /**
   * @constructor
   */
  constructor () {
    window.addEventListener('load', () => {
      if (window._wpemojiSettings) {
        window.twemoji = null
        window._wpemojiSettings = null
      }
      this.#status = new Status()
      this.#status.create()
      this.#reset = document.querySelector<HTMLDivElement>('status reset div')!
      this.#start = document.querySelector<HTMLDivElement>('status start div')!
      this.#startSound = document.getElementById('text-shooting-start') as HTMLAudioElement
      document.addEventListener('mousemove', (event) => {
        this.#mouseX = event.clientX
        this.#mouseY = event.clientY
      })
      this.#reset.addEventListener('click', () => {
        if (this.#isReset) {
          return
        }
        this.#isReset = true
        this.#status.hide()
        // The game has been started at least once when #isReset is false
        this.#fighter!.remove()
        this.#enemy!.remove()
        this.#stage!.remove()
        document.querySelectorAll('start-text').forEach((node) => {
          try {
            document.body.removeChild(node)
          } catch (e) {
            console.log(e)
          }
        })
        document.querySelectorAll('item').forEach((node) => {
          try {
            document.body.removeChild(node)
          } catch (e) {
            console.log(e)
          }
        })
        document.querySelectorAll('shot-fighter').forEach((node) => {
          try {
            document.body.removeChild(node)
          } catch (e) {
            console.log(e)
          }
        })
        document.querySelectorAll('shot-enemy').forEach((node) => {
          try {
            document.body.removeChild(node)
          } catch (e) {
            console.log(e)
          }
        })
      })
      this.#start.addEventListener('click', () => {
        if (!this.#isReset) {
          return
        }
        this.#isReset = false
        this.#url = location.href
        if (!this.#stage) {
          this.#stage = new Stage()
          this.#stage.create()
          this.#stage.setTarget()
        } else {
          this.#stage.create()
          this.#stage.setTarget()
        }
        this.#status.show()
        if (!this.#fighter) {
          this.#fighter = new Fighter()
          this.#fighter.create(this.#mouseX, this.#mouseY)
        } else {
          this.#fighter.start(this.#mouseX, this.#mouseY)
        }
        if (!this.#enemy) {
          this.#enemy = new Enemy(this.#fighter, 300)
          this.#enemy.create()
        } else {
          this.#enemy.start()
        }
        this.#startSound.pause()
        this.#startSound.currentTime = 0
        this.#startSound.play()
      })
      document.addEventListener('keydown', (event) => {
        if (event.shiftKey) {
          if (event.code === 'KeyS') {
            this.#start.click()
          } else if (event.code === 'KeyR') {
            this.#reset.click()
          }
        }
      })
      document.addEventListener('wheel', () => {
        clearTimeout(this.#timeoutId)
        this.#timeoutId = setTimeout(() => {
          if (this.#stage) {
            this.#stage.setTarget()
          }
        }, 300)
      })
      setInterval(() => {
        if (this.#isReset) {
          return
        }
        if (this.#url !== location.href) {
          this.#reset.click()
        }
      }, 1000)
      setInterval(() => {
        document.querySelectorAll('shot-fighter.is-hide').forEach((node) => {
          try {
            document.body.removeChild(node)
          } catch (e) {
            console.log(e)
          }
        })
        document.querySelectorAll('shot-enemy.is-hide').forEach((node) => {
          try {
            document.body.removeChild(node)
          } catch (e) {
            console.log(e)
          }
        })
      }, 60000)
    })
  }
}

export default defineUnlistedScript(() => {
  // eslint-disable-next-line no-new -- Main sets itself up in its constructor
  new Main()
})
