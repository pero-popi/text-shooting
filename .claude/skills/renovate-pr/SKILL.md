---
name: renovate-pr
description: Look into, merge or close the dependency update pull requests that Renovate opens on text-shooting. Use when the person mentions Renovate, the Dependency Dashboard, or a pull request that updates npm packages, GitHub Actions or the Node version.
---

# Handle Renovate pull requests

The settings are in `renovate.json` and README's "Dependency updates". Renovate opens pull requests on weekends (Japan time). Minor and patch updates come together in one pull request; major updates and 0.x packages come one at a time. Nothing merges automatically.

Look into one pull request at a time, report, and wait for the person's decision before merging or closing.

## 1. List them

- `gh pr list --author app/renovate`
- The issue "Dependency Dashboard" lists the updates still waiting (rate-limited or scheduled).

## 2. Look into one

1. What changes: `gh pr diff <number> --name-only`, and the lines of `package.json`, `.nvmrc` or the workflow files. A change of `package-lock.json` alone means the new version is inside the range already in `package.json`.
2. The CI: `gh pr checks <number>`. `check` (lint, unit tests, browser tests) and CodeQL must pass.
3. The release notes: read the pull request body (`gh pr view <number>`). For a major update, find the breaking changes in the first release of that major version.
4. Does it reach players? Only `wxt` and what it bundles end up in the zip. ESLint, stylelint, TypeScript, Vitest, Playwright and their plugins are tools only. For a tool, say so in the report.
5. For a major update, compare `main` and the pull request on this machine. Make sure the tool still does its job, not only that it passes:

   ```sh
   # on main, then again after: git fetch origin <branch> && git checkout FETCH_HEAD && npm ci
   npx eslint . -f json | node -e "const r=JSON.parse(require('fs').readFileSync(0));console.log(r.length,'files',r.reduce((n,f)=>n+f.messages.length,0),'messages')"
   npx eslint --print-config src/game/game.ts | node -e "const c=JSON.parse(require('fs').readFileSync(0));console.log(Object.values(c.rules).filter(v=>![0,'off'].includes(Array.isArray(v)?v[0]:v)).length,'rules on')"
   ```

   Use the same idea for other tools (stylelint: the files it checks and the rules it uses; TypeScript: `tsc --noEmit` and the build). Also check that plugins and presets support the new version (`npm view <plugin> peerDependencies`) and that the Node version in `.nvmrc` meets the new `engines`.
   For `wxt` or anything in the zip, also build (`npm run build`), run `npm run e2e`, and ask the person to try `.output/chrome-mv3` in Chrome.
   Afterwards go back: `git checkout main && npm ci`.
6. Packages that belong together (such as `stylelint` with `stylelint-config-standard` and `stylelint-config-recess-order`) may need to be raised in the same pull request. If one fails alone, say so and suggest doing them together in a separate change.

## 3. Report and decide

Tell the person, in a short table: what changes, the CI, whether it reaches players, what you compared, and your recommendation:

- **Merge**: CI passes and nothing else is needed.
- **Fix in a separate change**: code or settings must change. Make an OpenSpec change for it, and close the Renovate pull request once that is merged.
- **Skip**: close the pull request (`gh pr close <number>`). Renovate does not open it again for the same version.

## 4. Merge

1. With the person's yes: `gh pr merge <number> --rebase`. If `main` moved and the merge is refused, wait for Renovate to rebase the branch, or run `gh pr update-branch <number> --rebase`, then wait for the CI again.
2. Watch the CI on `main` for the new commit (`gh run list --branch main`).
3. Update this machine: `git checkout main && git pull --ff-only && npm ci`.
