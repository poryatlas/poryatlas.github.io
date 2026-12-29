# Pory Atlas

**English** · [简体中文](README.zh-CN.md)

[Pory Atlas](https://poryatlas.github.io/) brings together five developer tools, their releases and project notes. Start with a project to find the repository and related writing.

## Open the site locally

Use Node.js 22 or later and npm in the repository root. Dependency installation needs registry access or a populated cache. No GitHub sign-in or server is required.

```sh
npm ci --ignore-scripts
npm test
npm run build
```

Open `dist/index.html` directly in a browser. Open a project and use the red seal to return home. The build reads the local release snapshot.

- **Drafts.** Run `npm run preview` and open `preview/index.html` to include notes from `.local/notes/`. Keep both output directories and local drafts out of Git. Only `dist/` is intended for deployment.
- **Release data.** Save any edits to `src/releases.json` first. Optional `npm run refresh` replaces it with public GitHub release data from five projects, excluding drafts and prereleases. Run `git restore -- src/releases.json` to discard unstaged changes to a tracked snapshot. Rebuild after either operation.

## Publishing

Pull requests run checks only. After a merge to `main`, GitHub Actions refreshes the release list and publishes `dist/` to GitHub Pages. A daily build at 03:23 UTC also picks up new releases. A failed refresh stops deployment and leaves the last published site in place. Revert a published change through a new PR and confirm that the next deployment succeeds.

Write `content/<slug>.en.md` with a JSON header, a blank line and Markdown. Add `content/<slug>.zh.md` for a Chinese translation. See [docs/writing.md](docs/writing.md) for the format.

[Design](docs/DESIGN.md) · [Roadmap](docs/ROADMAP.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

The project license is undecided. See [docs/credits.md](docs/credits.md) for artwork sources and terms.
