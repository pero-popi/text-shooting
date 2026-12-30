import type { Scheduler } from './scheduler'

/**
 * Length of the frame that speeds are given for (see RULES), in milliseconds:
 * one frame of a 60Hz screen
 */
const BASE_FRAME = 1000 / 60

/**
 * The most that actors move in one frame, in base frames. Down to 30 frames a
 * second the game keeps its speed; below that, or after the page froze, it
 * slows down, so that shots never jump.
 */
const MAX_MOVE = 2

/**
 * How far from a whole number of base frames still counts as that number.
 * Frames of a 60Hz screen come slightly early or late, and must move exactly 1.
 */
const TOLERANCE = 0.1

/**
 * Size of the viewport
 */
export type Viewport = {
  /** Viewport width (window.innerWidth) */
  width: number
  /** Viewport height (window.innerHeight) */
  height: number
}

/**
 * What every actor needs to know about the current frame. Read once at the
 * start of the frame, so actors never read the page's layout themselves.
 */
export type Frame = Viewport & {
  /**
   * How much to move, from 0 to 1: 1 moves as far as one frame at 60Hz.
   * Speeds in RULES are multiplied by it.
   */
  step: number
}

/**
 * Reads the current viewport size
 * @returns Viewport
 */
const readViewport = (): Viewport => ({ width: window.innerWidth, height: window.innerHeight })

/**
 * How much actors move in a frame, in base frames
 * @param elapsed Time that has passed, in milliseconds
 * @returns From 0 to MAX_MOVE
 */
function moveFor (elapsed: number): number {
  const move = Math.min(Math.max(elapsed / BASE_FRAME, 0), MAX_MOVE)
  const whole = Math.round(move)
  return whole > 0 && Math.abs(move - whole) <= TOLERANCE ? whole : move
}

/**
 * Something the game loop moves every frame
 */
export interface Actor {
  /**
   * Move by frame.step. Called twice in a frame when the screen is slow.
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
   * Time the actors have been moved up to, in milliseconds: the frame before,
   * give or take what TOLERANCE left out. Undefined until the first frame.
   */
  #movedTo: number | undefined

  /**
   * Reads the current viewport size
   */
  #viewport: () => Viewport

  /**
   * @param scheduler Scheduler that owns the animation frames
   * @param viewport Reads the current viewport size (tests replace it)
   */
  constructor (scheduler: Scheduler, viewport: () => Viewport = readViewport) {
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
   * first frame immediately (as far as at 60Hz on every screen).
   * @param actor Actor
   */
  add (actor: Actor): void {
    if (actor.update({ ...this.#viewport(), step: 1 })) {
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
    this.#movedTo = undefined
    this.#scheduler.requestAnimationFrame((time) => this.#tick(time))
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
   * Update every actor for the time that has passed, then schedule the next
   * frame
   * @param time Time of this frame, in milliseconds
   */
  #tick (time: number): void {
    if (!this.#running) {
      return
    }
    const move = this.#moveUntil(time)
    // More than 1 is split, so that shots do not skip over small characters
    const times = Math.max(Math.ceil(move), 1)
    const frame = { ...this.#viewport(), step: move / times }
    for (let i = 0; i < times; i++) {
      this.#update(frame)
    }
    if (this.#running) {
      this.#scheduler.requestAnimationFrame((next) => this.#tick(next))
    }
  }

  /**
   * How much the actors move in the frame at the given time
   * @param time Time of the frame, in milliseconds
   * @returns Base frames, from 0 to MAX_MOVE
   */
  #moveUntil (time: number): number {
    if (this.#movedTo === undefined) {
      this.#movedTo = time
      return 1
    }
    const elapsed = time - this.#movedTo
    const move = moveFor(elapsed)
    // What rounding left out is carried over to the next frame, so that the
    // speed stays right; time beyond the most that actors move is dropped
    const dropped = elapsed > (MAX_MOVE + TOLERANCE) * BASE_FRAME
    this.#movedTo = dropped ? time : this.#movedTo + move * BASE_FRAME
    return move
  }

  /**
   * Update every actor once and remove the finished ones
   * @param frame The current frame
   */
  #update (frame: Frame): void {
    // Actors added during this update wait until the next one
    const actors = this.#actors.slice()
    const finished = new Set<Actor>()
    for (const actor of actors) {
      if (!actor.update(frame)) {
        finished.add(actor)
      }
    }
    if (finished.size > 0) {
      this.#actors = this.#actors.filter((actor) => !finished.has(actor))
      finished.forEach((actor) => actor.remove())
    }
  }
}
