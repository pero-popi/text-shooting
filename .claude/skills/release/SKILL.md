---
name: release
description: Release a new version of text-shooting. Use when the person wants to release, publish a new version, raise the version in package.json, push a v* tag, or write release notes for a GitHub release.
---

# Release text-shooting

README's "Releasing" is the short version of these steps. Ask the person before every step that commits, pushes, merges, tags or publishes, and wait for a clear yes.

## 1. See what is unreleased

1. `git checkout main && git pull --ff-only`
2. Find the last tag with `git describe --tags --abbrev=0`, then list the changes with `git log --oneline <tag>..main`.
3. Sort them into what players notice (game, popup, looks, sounds, permissions) and what they do not (tests, CI, dependencies, docs).
4. Propose the next version and tell the person why:
   - patch (`1.5.1` → `1.5.2`): fixes, nothing new for players
   - minor (`1.5.1` → `1.6.0`): something new for players
   - major: changes players must relearn, or new permissions
5. If `CLAUDE.md` or README no longer match the code (folders, names, commands), fix them in the same pull request.

## 2. Raise the version

1. Make a branch, such as `release-1.6.0`.
2. Set `"version"` in `package.json`. Run `npm install --package-lock-only` so `package-lock.json` has the same version.
3. Run `npm run lint`, `npm run test` and `npm run e2e`.
4. With the person's yes: commit (Japanese message, such as `バージョンを 1.6.0 にする`), push, and open a pull request with `gh pr create`.
5. Wait for the `check` CI (`gh pr checks <number> --watch`). If `main` moved, `gh pr update-branch <number> --rebase` and wait again.
6. With the person's yes: `gh pr merge <number> --rebase`. Then `git checkout main && git pull --ff-only`.

## 3. Tag

1. Check that `main` has the new version: `node -p "require('./package.json').version"`.
2. With the person's yes: `git tag v<version> && git push origin v<version>`. Tags cannot be deleted or moved later (ruleset), so check the version first.
3. Watch the Release workflow: `gh run list --workflow release.yml --limit 1`, then `gh run watch <id> --exit-status`.
4. It checks that the tag matches `package.json`, runs the lint and the tests, builds the zip and makes a draft release with `text-shooting-<version>-chrome.zip`. Check the draft: `gh release view v<version>`.

## 4. Release notes

Write them in the draft, Japanese first, then English, in the same shape as earlier releases (`gh release view <older tag>`):

```
## 変更点

- (what players notice, one line each)

(one line on what did not change, such as how to play and the permissions)

## インストール

(how to install from the zip)

---

## Changes

- ...

## Install

...
```

- Write for players, not developers. Leave out changes they do not notice, or sum them up in one line.
- Show the notes to the person. With their yes, set them with `gh release edit v<version> --notes-file <file>`.

## 5. Publish

1. With the person's yes: `gh release edit v<version> --draft=false`.
2. Tell the person the next step is theirs: download the zip from the release and upload it on the Chrome Web Store dashboard, following `store/README.md`. Do not upload it or press the store's buttons yourself.
