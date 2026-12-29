# Pory Atlas

**English** · [简体中文](README.zh-CN.md)

[Pory Atlas](https://poryatlas.github.io/) brings together six projects, their releases and project notes. Compare the same Lua example in the Sun and Moon palettes on the [Alola design preview](https://poryatlas.github.io/projects/alola/). Start with a project to find its repository and related writing.

The mountain chart shows 28 full UTC days of commits. [Project activity](https://poryatlas.github.io/activity/) lets you choose a project and a window of 7, 28 or 90 days. Select a date to open the original commits on GitHub. Counts cover all authors on each public `main` branch and exclude merges.

## Open the site locally

Use Node.js 22 or later and npm in the repository root. Dependency installation needs registry access or a populated cache. No GitHub sign-in or server is required.

```sh
npm ci --ignore-scripts
npm test
npm run build
```

Open `dist/index.html` directly in a browser. Open a project and use the red seal to return home. The build reads local release and activity snapshots.

- **Drafts.** Run `npm run preview` and open `preview/index.html` to include notes from `.local/notes/`. Keep both output directories and local drafts out of Git. Only `dist/` is intended for deployment.
- **Public data.** Save edits to `src/releases.json` and `src/activity.json` first. Optional `npm run refresh` replaces both with public releases (excluding drafts and prereleases) and commit history. Run `git restore -- src/releases.json src/activity.json` to discard unstaged changes to both snapshots. Rebuild after either operation.

## Publishing

Pull requests run checks only. After a merge to `main`, GitHub Actions refreshes both snapshots and publishes `dist/` to GitHub Pages. A daily build at 03:23 UTC also refreshes the profile images and activity pages. A failed refresh stops deployment and leaves the last published site in place. Revert a published change through a new PR and confirm that the next deployment succeeds.

Write `content/<slug>.en.md` with a JSON header, a blank line and Markdown. Add `content/<slug>.zh.md` for a Chinese translation. See [docs/writing.md](docs/writing.md) for the format.

[Design](docs/DESIGN.md) · [Roadmap](docs/ROADMAP.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

The project license is undecided. See [docs/credits.md](docs/credits.md) for artwork sources and terms.
