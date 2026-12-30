type TimerId = ReturnType<typeof setTimeout>

/**
 * Keeps track of timers, animation frames and event listeners so that
 * they can all be stopped at once with clear().
 */
export class Scheduler {
  /**
   * Pending timeouts
   */
  #timeouts = new Set<TimerId>()

  /**
   * Running intervals
   */
  #intervals = new Set<TimerId>()

  /**
   * Pending animation frames
   */
  #frames = new Set<number>()

  /**
   * Functions that remove registered event listeners
   */
  #listeners = new Set<() => void>()

  /**
   * Number of timers, frames and listeners that are still active
   */
  get size (): number {
    return this.#timeouts.size + this.#intervals.size + this.#frames.size + this.#listeners.size
  }

  /**
   * Same as window.setTimeout, but tracked
   * @param callback Function to call
   * @param delay Delay in milliseconds
   * @returns Timer ID
   */
  setTimeout (callback: () => void, delay: number): TimerId {
    const id = setTimeout(() => {
      this.#timeouts.delete(id)
      callback()
    }, delay)
    this.#timeouts.add(id)
    return id
  }

  /**
   * Same as window.clearTimeout
   * @param id Timer ID
   */
  clearTimeout (id: TimerId | undefined): void {
    if (id === undefined) {
      return
    }
    clearTimeout(id)
    this.#timeouts.delete(id)
  }

  /**
   * Same as window.setInterval, but tracked
   * @param callback Function to call
   * @param delay Interval in milliseconds
   * @returns Timer ID
   */
  setInterval (callback: () => void, delay: number): TimerId {
    const id = setInterval(callback, delay)
    this.#intervals.add(id)
    return id
  }

  /**
   * Same as window.requestAnimationFrame, but tracked
   * @param callback Function to call on the next frame, with the frame's time
   * in milliseconds
   * @returns Frame ID
   */
  requestAnimationFrame (callback: (time: number) => void): number {
    const id = requestAnimationFrame((time) => {
      this.#frames.delete(id)
      callback(time)
    })
    this.#frames.add(id)
    return id
  }

  /**
   * Same as target.addEventListener, but tracked
   * @param target Event target
   * @param type Event type
   * @param listener Listener
   * @param options Listener options
   */
  addEventListener<K extends keyof DocumentEventMap> (
    target: Document,
    type: K,
    listener: (event: DocumentEventMap[K]) => void,
    options?: AddEventListenerOptions
  ): void
  addEventListener<K extends keyof WindowEventMap> (
    target: Window,
    type: K,
    listener: (event: WindowEventMap[K]) => void,
    options?: AddEventListenerOptions
  ): void
  addEventListener<K extends keyof HTMLElementEventMap> (
    target: HTMLElement,
    type: K,
    listener: (event: HTMLElementEventMap[K]) => void,
    options?: AddEventListenerOptions
  ): void
  addEventListener (
    target: EventTarget,
    type: string,
    listener: (event: never) => void,
    options?: AddEventListenerOptions
  ): void {
    const handler = listener as EventListener
    target.addEventListener(type, handler, options)
    this.#listeners.add(() => {
      target.removeEventListener(type, handler, options)
    })
  }

  /**
   * Stop every timer, frame and listener registered here
   */
  clear (): void {
    this.#timeouts.forEach((id) => clearTimeout(id))
    this.#intervals.forEach((id) => clearInterval(id))
    this.#frames.forEach((id) => cancelAnimationFrame(id))
    this.#listeners.forEach((remove) => remove())
    this.#timeouts.clear()
    this.#intervals.clear()
    this.#frames.clear()
    this.#listeners.clear()
  }
}
