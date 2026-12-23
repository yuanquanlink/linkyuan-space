<div align="center">

# LinkYuan Space · 袁全个人网站

袁全（Link）的个人网站源码。线上站点用来看作品、研究、想法和近况。

<p>
  <a href="https://linkyuan-space.pages.dev/"><strong>在线访问</strong></a> ·
  <a href="#screenshots">网站截图</a> ·
  <a href="#site">网站内容与作品入口</a> ·
  <a href="#history">开发历程</a> ·
  <a href="#layout">目录导览</a> ·
  <a href="#run">本地运行与构建</a> ·
  <a href="#checks">检查脚本</a>
</p>

<p>
  <a href="https://linkyuan-space.pages.dev/"><img src="https://img.shields.io/badge/Live-linkyuan--space.pages.dev-0f766e?style=flat-square" alt="在线站点"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-22c55e?style=flat-square" alt="MIT 许可证"></a>
  <a href="https://github.com/yuanquanlink/linkyuan-space/actions/workflows/ci.yml"><img src="https://github.com/yuanquanlink/linkyuan-space/actions/workflows/ci.yml/badge.svg" alt="仓库检查"></a>
  <a href="https://github.com/yuanquanlink/linkyuan-space/stargazers"><img src="https://img.shields.io/github/stars/yuanquanlink/linkyuan-space?style=flat-square&color=f59e0b" alt="Stars"></a>
</p>

</div>

线上地址：[https://linkyuan-space.pages.dev/](https://linkyuan-space.pages.dev/)  
GitHub：[https://github.com/yuanquanlink](https://github.com/yuanquanlink)

<a id="screenshots"></a>
## 网站截图

下面几张图是 2026-12-23 用无头 Chromium 打开线上站点后截的真实页面。桌面宽度 1440×900，手机宽度 390×844。首页先跳过开场动画，再截首屏。

| 首页（桌面） | 首页（手机） |
| --- | --- |
| ![线上首页桌面截图：标题「我还在探索，也一直在创造。」](docs/screenshots/home-desktop.png) | ![线上首页手机截图](docs/screenshots/home-mobile.png) |

| 作品区（桌面） | 全部作品列表（桌面） |
| --- | --- |
| ![线上首页作品区截图](docs/screenshots/projects-desktop.png) | ![线上全部作品列表截图](docs/screenshots/works-list-desktop.png) |

作品手记页示例：

![湖工商雷达手记页桌面截图](docs/screenshots/project-radar-desktop.png)

仓库里另有一张社交分享图 [`content/share-site.png`](content/share-site.png)。它和上面的页面截图不是同一张图，也和 2026-12-23 线上的 [`/share/site.png`](https://linkyuan-space.pages.dev/share/site.png) 不是同一文件。

<a id="site"></a>
## 网站内容与作品入口

2026-12-23 打开线上首页时，页面标题是「袁全 Link｜AI 产品工程与互动艺术」，首屏标题是「我还在探索，也一直在创造。」导航包括作品、研究、想法宇宙、此刻、关于。

当天读取 [`/release.json`](https://linkyuan-space.pages.dev/release.json)，版本标识是 `spring-20261222-r7`。当天读取 [`/api/ideas`](https://linkyuan-space.pages.dev/api/ideas)，返回 10 篇公开想法。

线上作品手记（2026-12-23 均返回 200）：

| 作品 | 手记 | 状态（来自线上 `project-data.json`） |
| --- | --- | --- |
| 湖工商雷达 | [/projects/radar/](https://linkyuan-space.pages.dev/projects/radar/) | 公开测试 |
| Genesis OS | [/projects/genesis/](https://linkyuan-space.pages.dev/projects/genesis/) | 本地原型 |
| 互动皮影《借伞》 | [/projects/umbrella/](https://linkyuan-space.pages.dev/projects/umbrella/) | 开发中 |
| 星图 | [/projects/atlas/](https://linkyuan-space.pages.dev/projects/atlas/) | 已发布 |
| 口播工坊 | [/projects/koubo/](https://linkyuan-space.pages.dev/projects/koubo/) | 本地原型 |
| KINETIX 体序 | [/projects/kinetix/](https://linkyuan-space.pages.dev/projects/kinetix/) | 本地原型 |
| The One Life | [/projects/life/](https://linkyuan-space.pages.dev/projects/life/) | 本地原型 |
| 校园三维探索 | [/projects/campus/](https://linkyuan-space.pages.dev/projects/campus/) | 技术探索 |
| 纸艺卡丁 · 雪夜八音盒 | [/projects/kart-noel/](https://linkyuan-space.pages.dev/projects/kart-noel/) | 主力版本 r38 |
| 发条邮差：四季八音盒 | [/projects/music-box-post/](https://linkyuan-space.pages.dev/projects/music-box-post/) | 已发布 v2.0.0 |
| DSH 插件套件 | [/projects/dsh-plugins/](https://linkyuan-space.pages.dev/projects/dsh-plugins/) | 已开源 v1.4.0 |
| Agent Hub | [/projects/agent-hub/](https://linkyuan-space.pages.dev/projects/agent-hub/) | 已开源 |

其他公开入口：

- 想法文章示例：[/ideas/value-founder-20261120-1/](https://linkyuan-space.pages.dev/ideas/value-founder-20261120-1/)
- RSS：[/feed.xml](https://linkyuan-space.pages.dev/feed.xml)
- 站点地图：[/sitemap.xml](https://linkyuan-space.pages.dev/sitemap.xml)

本仓库里的 [`content/projects.json`](content/projects.json) 目前有 8 件作品，模板首屏文案也和上述线上页面不同。公开仓库是一份源码快照，和 2026-12-23 的线上版本并不相同。看当前站点，以线上页面为准。

<a id="history"></a>
## 开发历程

个人网站从 2026-10-17 的第一版，到 2026-12-22「原泉 · 递过去」上线，中间经历了多次改版。开发历程按时间记录每一版改了什么、为什么改、怎么验证的，并附版本时间线表和各版本当时的截图。

- [开发历程](docs/development-history.md)

**设计文档**

- [《递过去》产品设计文档（摘要）](docs/design/diguoqu-prd.md)
- [《递过去》视觉与动作规范（摘要）](docs/design/diguoqu-visual-and-motion.md)
- [《递过去》技术方案（摘要）](docs/design/diguoqu-technical-plan.md)
- [《递过去》验收单（摘要）](docs/design/diguoqu-acceptance-checklist.md)
- [2026-12-01 网站调研与改进建议（摘要）](docs/design/2026-12-01-research-and-improvements.md)

**验证记录**

- [「原泉 · 递过去」上线记录（摘要）](docs/verification/2026-12-22-launch-record.md)
- [2026-11 性能与平滑优化记录（摘要）](docs/verification/2026-11-performance-and-smoothing.md)
- [2026-12-01 完整版检查（摘要）](docs/verification/2026-12-01-complete-release-checks.md)

**有意思的小部分**

- [想法宇宙投稿台](docs/parts/ideas-universe-studio.md)
- [口播停顿整理小工具](docs/parts/koubo-pause-tool.md)
- [水环星尘视觉效果](docs/parts/water-ring-stardust.md)

<a id="layout"></a>
## 目录导览

```text
.
├── README.md                 本说明
├── LICENSE                   MIT
├── build.py                  静态站点构建脚本，输出到 dist/
├── content/
│   ├── projects.json         本仓库快照中的作品数据（8 件）
│   └── share-site.png        本仓库保存的分享图
├── src/
│   ├── index.template.html   首页模板
│   ├── paper.css             首页样式
│   ├── reading.css           阅读页样式
│   ├── site.js               首页交互
│   ├── public-routes.js      公开路由
│   ├── mark.svg              印记
│   └── logo-lockup.svg       字标
├── tests/                    既有检查与预览脚本
└── docs/
    ├── screenshots/          本 README 使用的线上截图
    ├── brand/                花名与标志说明
    └── 20261222-递过去上线记录.md
```

`src/site.js` 和 `src/public-routes.js` 会引用 `content-shared.js`。这份文件不在当前公开仓库里。构建脚本还会读取仓库外的想法快照、设计图版和候选发布文件。

<a id="run"></a>
## 本地运行与构建

环境：

- Python 3，以及 Pillow（`build.py` 使用 `PIL.Image`）
- 如需跑浏览器检查：Playwright，以及脚本里写明的 Microsoft Edge

构建命令：

```bash
python3 -m pip install pillow
python3 build.py
```

成功时会在仓库根目录生成 `dist/`。

当前公开仓库还不能单独完成这次构建。2026-12-23 在只有本仓库文件的环境里执行 `python3 build.py`，脚本在读取仓库外的想法快照时退出，没有生成 `dist/`。在补齐构建所需的外部文件之前，本地预览请直接打开线上站点，或使用作者自己保存的完整工作副本。

`tests/preview.mjs` 是本地预览服务器草稿，里面仍写着仓库外路径，当前公开仓库不能直接拿来启动。

<a id="checks"></a>
## 检查脚本

GitHub Actions 工作流 [`.github/workflows/ci.yml`](.github/workflows/ci.yml) 会运行 [`.github/scripts/check_repo.py`](.github/scripts/check_repo.py)。它检查这些可以在公开仓库里完成的事项：

- `content/projects.json` 能解析，且每条作品有 `id`、`name`、`status`
- `build.py` 与 `tests/*.py` 能通过语法编译
- `src/*.js` 与 `tests/preview.mjs` 能通过 `node --check`
- README 和 `docs/` 里的 Markdown 不含本机盘符路径，相对链接指向仓库内真实文件
- README 引用的截图文件存在，并且是 PNG

本地可同样执行：

```bash
python3 .github/scripts/check_repo.py
```

`tests/` 里原有的浏览器脚本没有放进上述 CI：

| 脚本 | 作用 | 当前限制 |
| --- | --- | --- |
| `tests/check.py` | 本地首页、作品、想法与阅读页检查，并截图到 `shots/` | 访问 `http://127.0.0.1:18930`，启动时指定 Edge |
| `tests/check2.py` | 导航、键盘、筛选、无脚本与路由检查 | 同上 |
| `tests/shots.py` | 按桌面和手机宽度截首页各段 | 同上 |
| `tests/debug_err.py` | 打开本地首页并打印脚本错误 | 同上 |
| `tests/check_prod_new.py` | 对线上站点做一组页面检查 | 启动时指定 Edge |
| `tests/preview.mjs` | 本地预览服务 | 依赖仓库外路径和已生成的 `dist/` |

2026-12-23 在本环境执行 `python3 tests/check.py` 时，Playwright 找不到 Edge，脚本在启动浏览器时退出。这些脚本要等本地预览服务和 Edge 都可用之后才能按原样运行。

## 文档

- [截图说明](docs/screenshots/README.md)
- [原泉 · 花名与标志说明](docs/brand/原泉-花名与标志说明.md)
- [2026-12-22 递过去上线记录](docs/20261222-递过去上线记录.md)（当日发布记录；其中的版本标识是 `paper-20261222`）

## 许可证

本仓库使用 [MIT License](LICENSE)。
