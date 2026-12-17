import type Scheduler from './scheduler'

/**
 * Something the game loop moves every frame
 */
export interface Actor {
  /**
   * Move one frame
   * @returns False when the actor is finished and should be removed
   */
  update (): boolean
  /**
   * Remove the actor's element from the page
   */
  remove (): void
}

/**
 * Runs a single requestAnimationFrame loop that updates every actor,
 * in the order they were added.
 * @public
 */
class GameLoop {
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
   * @constructor
   * @param scheduler Scheduler that owns the animation frames
   */
  constructor (scheduler: Scheduler) {
    this.#scheduler = scheduler
  }

  /**
   * Number of actors in the loop
   */
  get size (): number {
    return this.#actors.length
  }

  /**
   * Add an actor. Like the original per-actor loops, the actor moves its
   * first frame immediately.
   * @param actor Actor
   */
  add (actor: Actor): void {
    if (actor.update()) {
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
    for (const actor of actors) {
      if (!actor.update()) {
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

export default GameLoop
