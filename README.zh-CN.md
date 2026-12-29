# Pory Atlas

[English](README.md) · **简体中文**

[Pory Atlas](https://poryatlas.github.io/zh-CN/) 收录六个项目、正式版本和项目手记。在 [Alola 设计预览](https://poryatlas.github.io/zh-CN/projects/alola/)中，可以对照同一段 Lua 代码的日月配色。点开项目即可找到仓库与相关手记。

山脊和项目圆点展示最近 28 个完整 UTC 日的提交情况。打开[项目动态](https://poryatlas.github.io/zh-CN/activity/)，可按项目筛选近 7、28 或 90 天的记录。选择日期后可查看当天的提交并跳转到 GitHub 原文。统计涵盖各公开 `main` 分支的所有作者，排除合并提交。

## 在本地打开网站

请在仓库根目录使用 Node.js 22 或更高版本及 npm。安装依赖需要访问软件源或已有完整缓存。无需登录 GitHub 或启动服务器。

```sh
npm ci --ignore-scripts
npm test
npm run build
```

用浏览器直接打开 `dist/index.html`。打开项目，再点左上角的朱印返回首页。构建时读取本地版本和提交快照。

- **预览草稿。** 运行 `npm run preview`，打开 `preview/index.html` 即可查看包含 `.local/notes/` 草稿的版本。两个输出目录和本地草稿均不提交到 Git。部署时只使用 `dist/`。
- **刷新公开数据。** 请先备份对 `src/releases.json` 和 `src/activity.json` 的修改。可选命令 `npm run refresh` 会联网读取六个项目的正式版本和提交历史并覆盖这两份快照，排除草稿和预发布版本。可用 `git restore -- src/releases.json src/activity.json` 放弃两者未暂存的修改。刷新或恢复后请重新构建。

## 发布文章

PR 只运行检查。合入 `main` 后，GitHub Actions 刷新两份快照并把 `dist/` 发布到 GitHub Pages。每天 UTC 03:23 也会构建一次，更新主页图片与项目动态。刷新失败时停止部署，保留上一次成功发布的网站。需要回退时，通过新的 PR 撤销对应变更，并确认下一次部署成功。

在 `content/<slug>.en.md` 中依次填写 JSON 文件头、空行和 Markdown 正文。可添加 `content/<slug>.zh.md` 作为中文译文。格式详见 [docs/writing.md](docs/writing.md)。

[设计](docs/DESIGN.md) · [路线图](docs/ROADMAP.md) · [参与贡献](CONTRIBUTING.md) · [安全报告](SECURITY.md)

项目许可尚未确定。美术素材来源和条款见 [docs/credits.md](docs/credits.md)。
