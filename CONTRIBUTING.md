# Contributing

Use a topic branch and separate worktrees for parallel changes. Follow the [Pory Atlas project conventions](https://github.com/poryatlas/poryatlas/blob/main/docs/PROJECT_STRUCTURE.md). Check your Git author identity, `git status --short` and `git diff --cached` before committing.

## Local checks

With Node.js 22+ and npm, install from the lockfile using `npm ci --ignore-scripts`. After installation run `npm test` and `npm run build` offline. Expect successful exits and a readable `dist/index.html`. Check links and language navigation at narrow and wide widths.

For draft handling, run `npm run preview` with a harmless local note. Verify it appears in the preview and is absent from the production output. Never commit generated output, local drafts or credentials.

## Network and review

Only run `npm run refresh` when checking live GitHub releases and commit history. Check a sample date against the linked commits. Confirm that chart and calendar totals match for the same 28 days. Follow the [snapshot recovery instructions](README.md#open-the-site-locally) and review the diff before including data changes. Report local tests, network checks and hosted CI separately, including failures, retries and skipped checks.

Keep both READMEs and relevant tests current for user-facing changes. Update the writing guide for format changes and credits for new assets. Use the [PR template](.github/PULL_REQUEST_TEMPLATE.md) and report sensitive issues [privately](SECURITY.md).
