# Text Shooting

A Chrome extension that turns any web page into a shooting game.
The text on the page attacks you. Dodge its shots and destroy the text.

## Install

### From the Chrome Web Store (recommended)
Open [Text Shooting on the Chrome Web Store](https://chromewebstore.google.com/detail/text-shooting/bbapdklfpafeeblpjgeekhdlimjniaag) and click "Add to Chrome".

If you installed it from GitHub before, remove that copy on `chrome://extensions/` first, so that you do not have two of them.
The store version does not carry over your settings (sound on/off and your ship), so choose them again.

### From GitHub Releases
1. Download the latest zip file (`text-shooting-<version>-chrome.zip`) from [Releases](https://github.com/pero-popi/text-shooting/releases) and unzip it.
2. Open Chrome's extensions page:
   ```chrome://extensions/```
3. Turn on "Developer mode" at the top right.
4. Click "Load unpacked".
5. Select the unzipped folder and make sure the extension is turned on.

### Build it yourself
1. Run `npm install` and `npm run build` as shown in "Development" below.
2. Follow steps 2–5 above and select the `.output/chrome-mv3` folder.

## Development

Built with [WXT](https://wxt.dev/). Requires Node.js 22 or later.

```sh
npm install      # Install dependencies
npm run dev      # Start a development Chrome that reloads on changes
npm run build    # Build into .output/chrome-mv3
npm run zip      # Make the zip for distribution in .output
npm run lint     # ESLint, type check and stylelint
npm run test     # Unit tests (Vitest)
npm run e2e      # Browser tests (Playwright): builds .output/chrome-mv3-e2e and plays the game in Chromium
npm run icons    # Write the icon PNGs from assets/icon and the promo tile from store/promo-tile.svg
npm run sounds   # Synthesize the sound effects (WAV) with scripts/build-sounds.mjs
```

Instructions for Claude Code (coding rules, checks, how to handle pull requests) are in [CLAUDE.md](CLAUDE.md) and [.claude/skills/](.claude/skills/).

Materials for the Chrome Web Store are in [store/](store/). The privacy policy is [PRIVACY.md](PRIVACY.md).

Before the first `npm run e2e`, install the Chromium for Playwright with `npx playwright install chromium`.
The browser tests use a separate build (`npm run build:e2e`). Because Playwright cannot press the toolbar icon, that build loads the game by itself on `localhost` pages, and opens the game's shadow roots so the tests can read the score. The tests play on [e2e/fixtures/page.html](e2e/fixtures/page.html). The build for distribution has no content script and keeps the shadow roots closed.

GitHub Actions runs the lint, the unit tests and the browser tests on every push ([ci.yml](.github/workflows/ci.yml)).

### Source layout

```
src/
  entrypoints/   WXT entry points: game.ts (loaded into the page) and the popup
  game/          The game: game.ts runs it, preferences.ts and settings.ts keep the player's choices
    core/        Loop, timers, rectangles, rules and state
    actors/      Things that move: the fighter, shots, enemy attacks, items
    page/        Turning the page's text into enemies
    ui/          Start screen, game over panel, control bar, and tags.ts (names of the elements put on the page)
  popup/         The popup's logic
  i18n.ts        Text in the display language
  public/        Files copied as they are: style.css, _locales, icons, sounds
  test/          Test setup and tests of the files above (icons, messages, style.css)
e2e/             Browser tests (Playwright)
```

Tests sit next to the code they test (`loop.ts` and `loop.test.ts`). Everything the game puts on the page is named `ts-...` so it does not meet the page's own CSS.

### Dependency updates

[Renovate](https://docs.renovatebot.com/) (the Mend Renovate GitHub app) opens pull requests for updates of the npm packages, the GitHub Actions and the Node version in `.nvmrc`. The settings are in [renovate.json](renovate.json):

- Pull requests are opened on weekends (Japan time) only.
- Minor and patch updates come together in one pull request. Major updates, and any update of a package still at 0.x (such as WXT), come one package at a time.
- Nothing is merged automatically.

How to handle them:

1. Wait for the CI on the pull request. It runs the same checks as any other push.
2. Read the release notes of what changed. For a major update, check whether the code or the settings need to change.
3. If the CI passes and nothing else is needed, merge the pull request on GitHub, then check the CI on `main`.
4. If the update needs work, do it in a separate change and close the pull request when that is merged. To skip an update, close its pull request; Renovate does not open it again for the same version.

The list of pending updates is in the "Dependency Dashboard" issue.

### Releasing

1. Raise `version` in `package.json`, commit, and merge into `main`.
2. Push a tag with the same version, such as `v1.6.0`:
   ```sh
   git tag v1.6.0 && git push origin v1.6.0
   ```
3. [release.yml](.github/workflows/release.yml) checks that the tag matches `package.json`, runs the lint, the unit tests and the browser tests, builds the zip, and creates a draft release with the zip attached.
4. Write the release notes (Japanese and English) in the draft and publish it.
5. Upload the same zip on the Chrome Web Store dashboard (see [store/README.md](store/README.md)).

To try the build without a tag, run "Release" by hand on the Actions page. It only keeps the zip as an artifact for 7 days and creates no release.

## How to play

The game is shown in Japanese if Chrome's display language is Japanese, and in English otherwise.

### Starting a game
1. On the page you want to play, click the extension's icon in the toolbar (or press Alt+Shift+S).
2. Press "Play on this page" in the popup (or the Enter key). The page dims a little, a start screen appears in the middle, and the control bar appears at the bottom right.
3. Press "Start game" on the start screen (or the Enter key) to begin.

The first time you play, you can choose your ship from 8 emoji on the start screen. If you start without choosing, you play as ✈️.  
While the start screen is shown, you can still scroll the page and type in text fields.  
The game runs only in the tab where you pressed "Play on this page". Nothing is loaded into other pages.  
You can change the shortcut at `chrome://extensions/shortcuts`.

### Game over
When you run out of life, "GAME OVER" and your score appear in the middle of the screen.  
Press "Play again" (or the Enter key), or "Reset" on the control bar, to restore the page and return to the start screen.

### Control bar
Shown at the bottom right. It shows your score, your life (a gauge and a number such as "7/10", which turns red at 3 or less), your bombs, and a hint for what to press next.
- **Reset**  
Stops the game, restores the page and returns to the start screen.
- **Sound on / Sound off**  
Turns sound effects on or off.  
Off at first. Your choice is remembered.
- **End**  
Ends the game and removes the control bar.
- **Ship emoji** (top right)  
Choose your ship again. You can change it while playing.  
Your choice is remembered.

### Controls
- **Move**  
Mouse
- **Shot**  
Z key  
Hold to keep firing.
- **Bomb**  
X key  
Destroys all text and enemy shots on the screen. Text destroyed by a bomb does not count toward your score.

### Items (one appears every 200 characters destroyed)
- ❤️  
Restores 1 life.
- 💥  
Adds 1 bomb.
- ⚡  
Powers up your shot by 1 level.  
Up to 2 levels

### Status
- **SCORE**  
Number of characters destroyed
- **Life**  
When an enemy shot hits you, you lose 1 and your shot drops 1 level.  
Up to 10
- **Bombs**  
Bombs left

### Notes
- While playing, the Z and X keys control the game, even when a text field has focus.
- Shots hit text where it was when they were fired. Shots fired while scrolling miss text that has moved.
- After you scroll, text that comes into view becomes an enemy shortly after the mouse wheel stops.
- Text inside iframes does not become an enemy.
- Over iframes, the control bar and the panel in the middle of the screen, your ship disappears and cannot fire.
- Moving to another page or reloading ends the game. Press "Play on this page" again.
