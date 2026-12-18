import { expect, game, test } from './fixtures'

test('the chosen fighter and the sound setting are still there after reloading', async ({ page }) => {
  const g = game(page)
  // Never chosen yet: the start screen offers the fighters
  await expect(g.choose).toBeVisible()
  await expect(g.soundButton).toHaveAttribute('aria-pressed', 'false')

  await g.pick('rocket').click()
  await expect(g.fighterButton).toHaveText('🚀')
  await g.soundButton.click()
  await expect(g.soundButton).toHaveAttribute('aria-pressed', 'true')

  // Saving is asynchronous: reload until the saved settings show up
  await expect(async () => {
    await page.reload()
    await expect(g.startButton).toBeVisible()
    await expect(g.fighterButton).toHaveText('🚀', { timeout: 1000 })
    await expect(g.soundButton).toHaveAttribute('aria-pressed', 'true', { timeout: 1000 })
  }).toPass({ timeout: 10_000 })
  await expect(g.choose).toBeHidden()
})
