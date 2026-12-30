import type { Scheduler } from './scheduler'

/**
 * What every actor needs to know about the current frame. Read once at the
 * start of the frame, so actors never read the page's layout themselves.
 */
export type Frame = {
  /** Viewport width (window.innerWidth) */
  width: number
  /** Viewport height (window.innerHeight) */
  height: number
}

/**
 * Reads the current viewport size
 * @returns Frame
 */
const readViewport = (): Frame => ({ width: window.innerWidth, height: window.innerHeight })

/**
 * Something the game loop moves every frame
 */
export interface Actor {
  /**
   * Move one frame
   * @param frame The current frame
   * @returns False when the actor is finished and should be removed
   */
  update (frame: Frame): boolean
  /**
   * Remove the actor's element from the page
   */
  remove (): void
}

/**
 * Runs a single requestAnimationFrame loop that updates every actor,
 * in the order they were added.
 */
export class GameLoop {
  /**
   * Scheduler that owns the animation frames
   */
  #scheduler: Scheduler

  /**
   * Actors in the order they were added
   */
  #actors: Actor[] = []

  /**
   * Whether the loop is running
   */
  #running = false

  /**
   * Reads the current viewport size
   */
  #viewport: () => Frame

  /**
   * @param scheduler Scheduler that owns the animation frames
   * @param viewport Reads the current viewport size (tests replace it)
   */
  constructor (scheduler: Scheduler, viewport: () => Frame = readViewport) {
    this.#scheduler = scheduler
    this.#viewport = viewport
  }

  /**
   * Number of actors in the loop
   */
  get size (): number {
    return this.#actors.length
  }

  /**
   * Actors in the loop, in the order they were added
   */
  get actors (): readonly Actor[] {
    return this.#actors
  }

  /**
   * Add an actor. Like the original per-actor loops, the actor moves its
   * first frame immediately.
   * @param actor Actor
   */
  add (actor: Actor): void {
    if (actor.update(this.#viewport())) {
      this.#actors.push(actor)
    } else {
      actor.remove()
    }
  }

  /**
   * Start the loop
   */
  start (): void {
    if (this.#running) {
      return
    }
    this.#running = true
    this.#scheduler.requestAnimationFrame(() => this.#tick())
  }

  /**
   * Stop the loop and remove every actor
   */
  clear (): void {
    this.#running = false
    this.#actors.forEach((actor) => actor.remove())
    this.#actors = []
  }

  /**
   * Update every actor once, then schedule the next frame
   */
  #tick (): void {
    if (!this.#running) {
      return
    }
    // Actors added during this frame wait until the next frame
    const actors = this.#actors.slice()
    const finished = new Set<Actor>()
    const frame = this.#viewport()
    for (const actor of actors) {
      if (!actor.update(frame)) {
        finished.add(actor)
      }
    }
    if (finished.size > 0) {
      this.#actors = this.#actors.filter((actor) => !finished.has(actor))
      finished.forEach((actor) => actor.remove())
    }
    if (this.#running) {
      this.#scheduler.requestAnimationFrame(() => this.#tick())
    }
  }
}
