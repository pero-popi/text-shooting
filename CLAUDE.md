# text-shooting

A Chrome extension (Manifest V3) that turns any web page into a shooting game. Built with [WXT](https://wxt.dev/) and TypeScript (strict). People: see [README.md](README.md).

## Where things go

The map is in README's "Source layout". In short:

- `src/game/core/` loop, timers, rectangles, rules, state. No DOM of the page.
- `src/game/actors/` things that move on the page (fighter, shots, enemy attacks, items)
- `src/game/page/` reading the page's text and turning it into enemies
- `src/game/ui/` panels in shadow DOM, `theme.css`, and `tags.ts` (every element and class put on the page)
- `src/game/` root: `game.ts` ties them together; `settings.ts` / `preferences.ts` / `sound.ts` / `launch.ts`
- `src/popup/` the popup's logic; its HTML is `src/entrypoints/popup/index.html`
- `src/public/` copied as is: `style.css` (styles inside the page), `_locales/{en,ja}/messages.json`, icons, sounds
- `src/test/` test setup and tests that read files (icons, messages, style.css). Other tests sit next to their code: `loop.ts` and `loop.test.ts`.
- Do not create `utils/`, `components/`, `composables/` or `hooks/` under `src/`: WXT auto-imports them.

## Code style

ESLint (neostandard), `tsc` and stylelint (with `@stylistic`) check the basics in TypeScript and CSS: 2 spaces; in TypeScript no semicolons and single quotes; in CSS double quotes. `npx eslint --fix .` and `npx stylelint --fix "src/**/*.css"` fix most of it. Beyond them:

- Imports across areas use `@/` (`@/i18n`, `@/game/launch`). Inside `src/game/` use relative paths.
- Named exports only (`export class Game`). ESLint stops `export default` except in `src/entrypoints/` and the tools' config files.
- Classes keep state in `#private` fields. Prefer small classes with one job.
- Pass browser APIs and other outside things in through the constructor (as `Game` takes a `SettingsStore`, `Measure`, `Sound`, `random`). Tests then pass fakes instead of mocking globals.
- Everything added to the page is named `ts-...` (elements `ts-char`, body classes `ts-playing`, state classes `ts-hide`, CSS variables `--ts-...`, keyframes `ts-...`). Add new names to `src/game/ui/tags.ts` and use them from there, not as strings; `src/test/style.test.ts` checks `style.css` against it. Classes inside the shadow DOM panels (such as `is-low`) are not affected by the page and need no prefix.
- Numbers that decide how the game plays (life, bombs, items, timing, speed) go in `RULES` in `src/game/core/state.ts`. How long an effect shows stays next to the code that draws it.
- Text shown to the player goes in both `_locales/en` and `_locales/ja` and is read with `t()` from `@/i18n`.
- JSDoc on exported functions and classes: one line of what it is, then `@param` / `@returns`. Comments explain why, not what.
- Write code, comments, README and these instructions in English. Commit messages, release notes (Japanese first, then English) and `store/README.md` are in Japanese.

## Checks

After a change, run `npm run lint` and `npm run test`. If it touches the page, the panels, the popup, `style.css` or `wxt.config.ts`, also run `npm run e2e`. For changes a person must see or hear (looks, sounds), build and ask them to load `.output/chrome-mv3` in Chrome.

## Git and pull requests

- `main` is protected by rulesets: changes go through a pull request, the `check` CI must pass on a branch that is up to date with `main` (`gh pr update-branch --rebase`), and merges are "Rebase and merge" (or squash). No force pushes.
- Ask the person before each commit, push, merge, tag or release.
- Renovate pull requests: use the `renovate-pr` skill. Releases: use the `release` skill.
- Pushing a `v*` tag runs `release.yml`, which makes a draft release. Tags cannot be deleted or moved.

## Do not

- Rename the storage keys `soundEnabled` and `fighter`; players would lose their settings.
- Add permissions to the manifest (now `activeTab`, `scripting`, `storage`) without the person deciding to.
- Make the shadow roots `open` or add content scripts in the build for distribution. Only the `e2e` mode does that (`SHADOW_MODE` in `src/game/ui/shadow.ts`, `wxt.config.ts`).
- Upload to the Chrome Web Store or press its submit buttons. The person does that.
- Put secrets, personal data or local paths in the repository; it is public.
