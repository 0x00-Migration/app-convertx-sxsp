# ConvertX for Dopame OS

把自托管的文件转换服务 ConvertX 打包成 Dopame OS 应用：界面、Elysia 后端、ffmpeg 与 pandoc 都随包，离线可用。

## 原项目

- 地址：https://github.com/C4illin/ConvertX
- 版本：`v0.20.0`（commit `42224e3f1f1ad0eb6e6d2bac661a5b3f2b2a2976`），`upstream/` 子模块固定在这个标签
- 许可证：AGPL-3.0（根目录 `LICENSE`）

## 改了什么

- **随包运行方式**：`src/server.ts` 是 acdev 后端入口，先设置 ConvertX 需要的环境变量，再加载后端。数据目录一律用 `ACDE_APP_DATA`，不再依赖进程当前目录。
  - `HTTP_ALLOWED=true`：否则登录 cookie 带 `Secure`，在 `http://acde.local` 上永远发不回来。
  - `AUTO_DELETE_EVERY_N_HOURS=0`：保留转换历史，历史记录才可用。
  - `JWT_SECRET` 首次启动生成并保存在数据目录，重载/重启后登录仍然有效。
  - `ACCOUNT_REGISTRATION=true`：首个账号之后还能通过 `/register` 注册。
- **随包工具**：`public/tools/` 放 ffmpeg 与 pandoc 的 Linux x86_64/aarch64 压缩包，后端首次启动按 `process.arch` 解压到 `$ACDE_APP_DATA/.tools/<arch>` 并放到 `PATH` 最前。上游按命令名调用 `ffmpeg`/`pandoc`，不用改转换器代码。
- **只提供能用的转换器**：`src/convertx/converters/main.ts` 把转换器裁剪为 ffmpeg 与 pandoc，并移除 pandoc 需要 LaTeX 的 PDF/beamer 目标；界面不再展示未随包工具的能力。
- **静态资源**：去掉 Elysia 的 `staticPlugin` 与运行时 Tailwind 构建。`public/` 由 acdev 打进包内并在 `/` 提供；`generated.css` 在构建时生成。
- **表单提交**：Dopame 运行时不做顶层 POST 导航，`src/convertx/components/base.tsx` 用 `fetch` 提交 POST 表单并跟随服务端重定向；`/convert` 会在结果完成后才跳转，避免开发运行时因页面导航重启后端而中断转换。
- **下载**：Dopame 打包运行时与 `acdev dev` 对浏览器下载的支持不同，`public/download.js` 用 `acde:fs` 把结果写进应用声明的 Downloads 目录，重名自动加序号，并显示保存状态。
- **删除确认**：历史页的 `confirm()` 改为页面内原生 `<dialog>`，删除结果显示为文字状态；`alert()` 同样改为页面状态。
- **无障碍/总管语义**：图标按钮和下载链接补 `aria-label`，历史勾选框加可读名称，对话框有标题和角色，状态变化写成文字。
- **表格操作列**：操作单元格由 `td { display:flex }` 改为 `td > div`，Dopame 渲染器下图标不再被压成 0×0。

`src/convertx/` 是 `upstream/src/` 的适配副本；`patches/0001-adapt-to-dopame.patch` 记录了全部差异，`patches/README.md` 写了核对方法。

## 服务

随包带的：

| 程序 | 版本 | 用途 | 许可证 |
| --- | --- | --- | --- |
| ffmpeg | 7.0.2 static (x86_64)、master-latest (aarch64) | PNG→WebP、MP4→MP3 及其它 ffmpeg 格式 | GPL-3.0 |
| pandoc | 3.14 (x86_64 / aarch64) | Markdown→DOCX 及其它文档格式 | GPL-2.0-or-later |

- 后端：Bun + Elysia，监听 `3000`；运行时把它改成应用私有 AF_UNIX 套接字（`$ACDE_APP_SOCKETS/3000.sock`），不开 TCP 端口。
- 数据库：`bun:sqlite`，文件在 `$ACDE_APP_DATA/convertx.sqlite`；上传与输出在 `$ACDE_APP_DATA/uploads`、`$ACDE_APP_DATA/output`。
- 没有外部服务需要现场安装。

许可证文本：`vendor/bin/FFMPEG-GPLv3.txt`、`vendor/bin/PANDOC-GPL-2.0.txt`，汇总见 `THIRD_PARTY_NOTICES.md`。

## 核心功能怎么验

1. **注册登录**：首次打开进入 Setup，填邮箱和密码 → 创建后进入 Convert 页；右上角 Logout → Login 用同一账号登录；`/register` 可再注册一个账号。
2. **PNG 转 WebP 并下载**：Convert 页选择一张 PNG → 在 “Search for conversions” 里输入 `webp` → 点 ffmpeg 分组下的 `webp` → Convert → 结果页显示 `test.webp`、`Done` → 点该行的下载图标 → 页面右下显示 `Saved test.webp to Downloads.`，Downloads 目录里是 RIFF/WebP 文件。
3. **Markdown 转 DOCX**：选择 `.md` 文件 → 选 pandoc 的 `docx` → Convert → 结果页 `test.docx`、`Done`；下载后 `file` 识别为 `Microsoft Word 2007+`，正文含 Markdown 内容。
4. **MP4 转 MP3**：选择 `.mp4` → 选 ffmpeg 的 `mp3` → Convert → 结果页 `test.mp3`、`Done`；下载后 `file` 识别为 MPEG ADTS layer III。
5. **历史记录**：History 页列出每次转换，展开可看输入/输出文件名；行内查看、下载、单个删除都可用；勾选多条后 “Delete Selected” 弹出页面内确认框，确认后行消失并显示 `Deleted N job(s).`。

已在干净 Dopame OS `26.11`（build `26.11.20261121.2786a2a`，x86_64 guest）安装 `.acde` 实测：桌面能启动应用；注册登录、PNG→WebP（96 B RIFF/WebP）、MD→DOCX（Word 2007+，正文正确）、MP4→MP3（MPEG layer III）、三项下载字节一致、History 列出 3 条记录。随包的 `ffmpeg 7.0.2-static`（含 libwebp/libmp3lame）和 `pandoc 3.14` 在 guest 内实际执行。

## 构建与安装

```bash
git clone --recurse-submodules <repo>
cd <repo>
bun install --frozen-lockfile
bun run build:css
acdev check --platform linux
acdev build
```

安装到 Dopame OS：

```bash
mkdir -p ~/.local/share/acde/packages
cp -a .acde ~/.local/share/acde/packages/convertx
# 注销并重新登录桌面，从桌面启动 ConvertX
```

开发：

```bash
bun run build:css   # 改了 src/convertx 的 class 后运行
acdev dev
```

`acdev dev` 的单应用启动器有两个已知限制，应用已绕开，但验收时值得知道：

- 顶层 POST 表单导航不执行，所以 POST 表单由页面脚本用 `fetch` 提交。
- 页面触发的浏览器下载不保存，所以下载链接经 `acde:fs` 写入 Downloads。
- 开发运行时在页面导航时会重启后端；转换提交后会等任务完成再跳转结果页，因此转换不会被重启打断。

## 新功能

- 页面内删除确认框、下载保存状态提示、按需解压随包工具、历史保留（不再 24 小时自动删除）。
- 下载重名自动编号，大文件走分块写入。
- 验证：历史页勾选两条 → Delete Selected → 对话框 → Delete；结果页点下载两次 → Downloads 里出现 `test.webp` 与 `test (2).webp`。

## 总管

- 总管能操作：Convert 页的文件选择框、转换搜索框、格式按钮和 Convert 按钮都有可读名称；结果页每行下载/查看链接带 `aria-label`；历史页每行勾选框、查看、删除带任务编号；删除对话框有标题、说明和 Cancel/Delete 按钮；保存结果、删除结果以文字状态呈现。
- 总管能调用：**尚未声明 actions**，这一加分项未完成。CI 和干净 guest 使用的 acdev 1.2.3 已提供 `acde:actions` 与 `acdev action`；待补时把 `png_to_webp`、`markdown_to_docx`、`mp4_to_mp3` 三个功能声明到 `acde.config.jsonc`，处理函数复用 `/upload`、`/convert`、`/results/:id` 流程。

## AI 工具

- omp 编码助手（deepseek/deepseek-v4-flash），配合 acdev 0.1.3 的 `inspect`/`act`/`eval`/`shot`/`console`/`network` 做宿主运行时验证；用 acdev 1.2.3 构建、在 Dopame OS guest 内验证安装与转换。
