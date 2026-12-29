# Static publishing design

An author should be able to review a draft offline while a reader browses published notes and follows release links to the original projects. Pages must work from a local file and on GitHub Pages without an application server.

- **Content.** English is the primary edition. A matching Chinese file is optional. A missing translation must leave the original accessible. Each language opens on the project directory. Its Writing link appears with its first article.
- **Project cards.** A localized stage label can stand in for a language while a project is in design. A project with a `darkArt` basename uses its night emblem and banner in dark mode. The site switch overrides the system preference. Alola keeps both code samples visible for comparison. A project appears in the release list only after its first public release.
- **Build.** The build script combines published Markdown, local artwork, project metadata and the release and activity snapshots into `dist/`. Relative links keep the result portable. Only preview mode reads `.local/notes/` and writes to `preview/`.
- **Freshness.** Refresh queries public GitHub releases for the repositories in `src/projects.mjs`. It checks up to 30 entries per repository before filtering, so the snapshot is a recent selection, not a complete archive. The same command reads public commits. All requests must succeed before replacement. Ordinary builds work with the previous snapshot.
- **Publication.** The Pages workflow checks pull requests without publishing. Pushes to `main`, scheduled runs and manual deployments refresh data and build the site. Only `dist/` goes to Pages. Public metadata requires no personal access token.

## Project activity

The build anchors both views to the last complete UTC day saved by the refresh. The refresh paginates `main` for 90 days and keeps only the project key, committer date, SHA and first line of each non-merge commit. Author identity is irrelevant to these totals. A failed or repeated page stops the refresh.

The profile reads `activity-light.svg`, `activity-dark.svg` and `activity-small.svg` from each language root. The small SVG follows the embedding page’s color scheme. One foreground line and the rows of dots share the last 28 dates, including quiet days. The vertical scale fits the largest daily total. Labels highlight up to two peaks at least seven days apart. Dates use the snapshot cutoff even if an image is cached. The animation plays once and respects reduced motion.

The site links to `activity/`. With JavaScript, readers can choose a project, period and day. Without it, the same dated commit links are available in reverse chronological order. No browser requests to the GitHub API are needed.

## Acceptance

Open each output directly. Follow an article link and return home, check both languages at phone and desktop widths, and confirm that project links point to the intended repositories. A uniquely named local draft should appear only in preview. Compare a sampled release and a day of commits with GitHub separately when online. Check that the profile images and the 28-day view agree. Test a quiet date range, a language change and the theme switch.
