import { test as base, chromium, type BrowserContext, type Locator, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

/**
 * The build for the browser tests (npm run build:e2e). It loads the game by
 * itself on localhost pages, because Playwright cannot press the toolbar icon.
 */
const EXTENSION_PATH = fileURLToPath(new URL('../.output/chrome-mv3-e2e', import.meta.url))

/**
 * Address of the test page. No server runs there: the browser's requests are
 * answered with fixtures/page.html.
 */
export const PAGE_URL = 'http://localhost:4173/'

const PAGE_HTML = readFile(new URL('./fixtures/page.html', import.meta.url), 'utf8')

type Fixtures = {
  context: BrowserContext
  page: Page
}

/**
 * Each test gets a new Chromium with the extension and empty storage, and a
 * page where the game has loaded
 */
export const test = base.extend<Fixtures>({
  // eslint-disable-next-line no-empty-pattern
  context: async ({}, use) => {
    const context = await chromium.launchPersistentContext('', {
      // The Chromium that comes with Playwright can load extensions, also
      // without a window
      channel: 'chromium',
      args: [
        `--disable-extensions-except=${EXTENSION_PATH}`,
        `--load-extension=${EXTENSION_PATH}`
      ]
    })
    const html = await PAGE_HTML
    await context.route(`${PAGE_URL}**`, (route) => route.fulfill({ contentType: 'text/html', body: html }))
    await use(context)
    await context.close()
  },
  page: async ({ context }, use) => {
    const page = await context.newPage()
    await page.goto(PAGE_URL)
    await use(page)
  }
})

export { expect } from '@playwright/test'

/**
 * Parts of the game on the page. The shadow roots are open in the e2e build,
 * so these locators reach inside them.
 */
export function game (page: Page) {
  const bar = page.locator('text-shooting-bar')
  const center = page.locator('text-shooting-center')
  return {
    bar,
    center,
    startButton: center.locator('[data-name="start"]'),
    againButton: center.locator('[data-name="again"]'),
    overTitle: center.locator('.over-title'),
    overScore: center.locator('.over .score'),
    choose: center.locator('.choose'),
    pick: (fighter: string) => center.locator(`[data-name="pick"][data-fighter="${fighter}"]`),
    score: bar.locator('.score span'),
    bombs: bar.locator('.bombs'),
    resetButton: bar.locator('[data-name="reset"]'),
    soundButton: bar.locator('[data-name="sound"]'),
    endButton: bar.locator('[data-name="end"]'),
    fighterButton: bar.locator('[data-name="fighter"]'),
    chars: page.locator('char'),
    targets: page.locator('char[data-target="true"]')
  }
}

/**
 * Read a number shown with separators, such as "1,234"
 * @param locator Element that shows the number
 * @returns The number
 */
export async function numberIn (locator: Locator): Promise<number> {
  return Number((await locator.textContent() ?? '').replace(/\D/g, ''))
}

/**
 * Where the fighter waits: below the text, far from the enemies, and away
 * from the control bar at the bottom right
 */
export const BELOW_TEXT = { x: 300, y: 760 }
