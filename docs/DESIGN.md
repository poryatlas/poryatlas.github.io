# Static publishing design

An author should be able to review a draft offline while a reader browses published notes and follows release links to the original projects. Pages must work from a local file and on GitHub Pages without an application server.

- **Content.** English is the primary edition. A matching Chinese file is optional. A missing translation must leave the original accessible. Each language opens on the project directory. Its Writing link appears with its first article.
- **Build.** The build script combines published Markdown, local artwork, project metadata and the release snapshot into `dist/`. Relative links keep the result portable. Only preview mode reads `.local/notes/` and writes to `preview/`.
- **Freshness.** Refresh queries public GitHub releases for the five repositories in `src/projects.mjs`. It checks up to 30 entries per repository before filtering, so the snapshot is a recent selection, not a complete archive. All requests must succeed before replacement. Ordinary builds work with the previous snapshot.
- **Publication.** The Pages workflow checks pull requests without publishing. Pushes to `main`, scheduled runs and manual deployments refresh data and build the site. Only `dist/` goes to Pages. Public metadata requires no personal access token.

## Acceptance

Open each output directly. Follow an article link and return home, check both languages at phone and desktop widths, and confirm that project links point to the intended repositories. A uniquely named local draft should appear only in preview. Compare a sampled release tag and link with GitHub separately when online.
