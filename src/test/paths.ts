import { resolve } from 'node:path'

/**
 * Root of the repository, for tests that read files such as icons, sounds
 * and wxt.config.ts. Using it keeps those tests working when files move.
 */
export const ROOT = resolve(__dirname, '../..')

/**
 * Path of a file in the repository
 * @param parts Path from the root, such as 'src/public/icon/16.png'
 * @returns Absolute path
 */
export function fromRoot (...parts: string[]): string {
  return resolve(ROOT, ...parts)
}
