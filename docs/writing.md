# Publish a note

1. Create `.local/notes/` locally. Save `.local/notes/first-note.en.md` as UTF-8. Keep the metadata on top, followed by a blank line and trusted Markdown.

```md
{
  "title": "One project, two terminals",
  "summary": "How different SSH sessions choose a route.",
  "date": "2026-12-29",
  "tags": ["hoopa"]
}

Open the [project guide](https://github.com/poryatlas/Hoopa).

## What to check

Record what you expected and what happened.
```

2. Use a lowercase slug with digits and hyphens. Use a real UTC publication date. The optional `tags` list accepts `lapra`, `hoopa`, `azalea`, `devon`, `alola` and `sheba`. Each project gets an automatic backlink. An optional translation uses the same slug with `.zh.md`. Put articles in plain Markdown, link to external sources with HTTPS and keep the first heading for the generated title. The renderer expects trusted author content and permits HTML.
3. Run `npm run preview` and open `preview/writing/index.html`. Check narrow and wide layouts, language switches, links and image descriptions. Local notes display a draft label. They stay out of Git, RSS and the Pages artifact. This directory is on shared storage. Keep sensitive material out of it.
4. When ready for public review, move the files into `content/`, creating that directory as needed. Do not leave copies under `.local/notes/`. Every article in `content/` is published regardless of date. The site's source repository is public, so pushing a branch exposes its contents even before deployment.
5. Run `npm test` and `npm run build`. Verify the article, project links and `dist/feed.xml` or `dist/zh-CN/feed.xml`. Commit only the intended source files and open a PR. Review the diff and hosted checks. Once the workflow is installed, merging to `main` triggers publication. Check the deployed article and feed. Revert the content commit through a PR to withdraw a published article. Public history and copies in feed readers can persist.
