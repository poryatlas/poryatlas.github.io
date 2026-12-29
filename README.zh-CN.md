# Pory Atlas

[English](README.md) · **简体中文**

[Pory Atlas](https://poryatlas.github.io/zh-CN/) 收录五个开发工具、正式版本和项目手记。点开项目即可找到仓库与相关手记。

## 在本地打开网站

请在仓库根目录使用 Node.js 22 或更高版本及 npm。安装依赖需要访问软件源或已有完整缓存。无需登录 GitHub 或启动服务器。

```sh
npm ci --ignore-scripts
npm test
npm run build
```

用浏览器直接打开 `dist/index.html`。打开项目，再点左上角的朱印返回首页。构建时读取本地版本快照。

- **预览草稿。** 运行 `npm run preview`，打开 `preview/index.html` 即可查看包含 `.local/notes/` 草稿的版本。两个输出目录和本地草稿均不提交到 Git。部署时只使用 `dist/`。
- **刷新版本。** 请先备份对 `src/releases.json` 的修改。可选命令 `npm run refresh` 会联网读取五个项目的 GitHub 公开版本并覆盖快照，排除草稿和预发布版本。快照纳入 Git 跟踪后，可用 `git restore -- src/releases.json` 放弃未暂存的修改。刷新或恢复后请重新构建。

## 发布文章

PR 只运行检查。合入 `main` 后，GitHub Actions 刷新版本列表并把 `dist/` 发布到 GitHub Pages。每天 UTC 03:23 也会构建一次，收录新版本。刷新失败时停止部署，保留上一次成功发布的网站。需要回退时，通过新的 PR 撤销对应变更，并确认下一次部署成功。

在 `content/<slug>.en.md` 中依次填写 JSON 文件头、空行和 Markdown 正文。可添加 `content/<slug>.zh.md` 作为中文译文。格式详见 [docs/writing.md](docs/writing.md)。

[设计](docs/DESIGN.md) · [路线图](docs/ROADMAP.md) · [参与贡献](CONTRIBUTING.md) · [安全报告](SECURITY.md)

项目许可尚未确定。美术素材来源和条款见 [docs/credits.md](docs/credits.md)。
