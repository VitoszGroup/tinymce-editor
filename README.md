# TinyMCE 在线编辑器

此站点使用 TinyMCE 8.11.1。点击“打开 HTML”可以读取本地的 HTML、HTM 或 TXT 文件。标题、列表、表格等内容显示在可视化编辑区中，内嵌样式也会应用到编辑区、预览和下载文件。草稿保存在当前浏览器，原文件保持原样。

预览适用于静态 HTML。单独存放的本地图片和样式表可通过内嵌或使用浏览器可访问的网址来显示。

在 GitHub 的 **Settings → Pages** 中选择从 `main` 分支的 `/ (root)` 发布。也可以在这个目录运行 `python -m http.server 8000`，然后打开 `http://localhost:8000/`。

TinyMCE 发行包中的许可证和第三方声明见 [license.md](license.md) 和 [notices.txt](notices.txt)。[TinyMCE 8.11.1 对应源代码](https://github.com/tinymce/tinymce/tree/8.11.1)采用 GNU GPL v2 或更新版本。核心文件 `tinymce.min.js` 保留发行包中的原样。`tinymce-resources.js` 将发行包中的主题、插件等资源与 [TinyMCE 8 社区简体中文语言包](https://www.tiny.cloud/get-tiny/language-packages/)合并。
