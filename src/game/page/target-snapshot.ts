import { intersects, rectOf, type Rect } from '../core/rect'
import { STATE_CLASSES } from '../ui/tags'

/**
 * Side of one grid cell, in pixels. Characters are a few dozen pixels at
 * most, so a cell holds only a handful of them.
 */
const CELL = 64

/**
 * A target and where it was when the snapshot was taken
 */
type Entry = {
  node: HTMLElement
  rect: Rect
  /** Position in the target list; the earliest one wins when several are hit */
  index: number
}

/**
 * Positions of the targets at one moment, sorted into a grid so that a shot
 * only checks the targets near it. A shot keeps the snapshot it was fired
 * with, so it hits targets where they were when it was fired.
 */
export class TargetSnapshot {
  /**
   * Targets in list order
   */
  #entries: Entry[]

  /**
   * Target indexes by grid cell
   */
  #grid = new Map<string, number[]>()

  /**
   * Measure the targets once
   * @param targets Targets in list order
   * @param measure Reads where a target is (tests replace it)
   */
  constructor (targets: HTMLElement[], measure: (node: HTMLElement) => Rect = rectOf) {
    this.#entries = targets.map((node, index) => ({ node, rect: measure(node), index }))
    for (const entry of this.#entries) {
      TargetSnapshot.#forEachCell(entry.rect, (cellKey) => {
        const cell = this.#grid.get(cellKey)
        if (cell) {
          cell.push(entry.index)
        } else {
          this.#grid.set(cellKey, [entry.index])
        }
      })
    }
  }

  /**
   * Number of targets in the snapshot
   */
  get size (): number {
    return this.#entries.length
  }

  /**
   * Find the target a shot hits: of the targets that are not destroyed and
   * overlap the shot, the one that comes first in the list
   * @param shot Where the shot is
   * @returns The target hit, if any
   */
  hit (shot: Rect): HTMLElement | undefined {
    let best: Entry | undefined
    TargetSnapshot.#forEachCell(shot, (cellKey) => {
      for (const index of this.#grid.get(cellKey) ?? []) {
        if (best && best.index <= index) {
          continue
        }
        const entry = this.#entries[index]!
        // Like v1.1.0, which measured at every shot, characters the page has
        // removed since the snapshot was taken cannot be hit
        if (!entry.node.classList.contains(STATE_CLASSES.hide) && entry.node.isConnected && intersects(shot, entry.rect)) {
          best = entry
        }
      }
    })
    return best?.node
  }

  /**
   * Call back with the key of every grid cell a rectangle touches
   * @param rect Rectangle
   * @param visit Called with each cell key
   */
  static #forEachCell (rect: Rect, visit: (cellKey: string) => void): void {
    const left = Math.floor(rect.left / CELL)
    const right = Math.floor(rect.right / CELL)
    const top = Math.floor(rect.top / CELL)
    const bottom = Math.floor(rect.bottom / CELL)
    for (let x = left; x <= right; x++) {
      for (let y = top; y <= bottom; y++) {
        visit(`${x},${y}`)
      }
    }
  }
}
