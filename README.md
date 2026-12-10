# TinyMCE 在线编辑器

此站点使用 TinyMCE 8.11.1。打开网站即可编辑富文本，也可以用“下载 HTML”把内容保存为文件。草稿保存在当前浏览器，更换浏览器或设备时可以用下载的文件保留内容。

在 GitHub 的 **Settings → Pages** 中选择从 `main` 分支的 `/ (root)` 发布。也可以在这个目录运行 `python -m http.server 8000`，然后打开 `http://localhost:8000/`。

TinyMCE 发行包中的许可证和第三方声明见 [license.md](license.md) 和 [notices.txt](notices.txt)。[TinyMCE 8.11.1 对应源代码](https://github.com/tinymce/tinymce/tree/8.11.1)采用 GNU GPL v2 或更新版本。核心文件 `tinymce.min.js` 保留发行包中的原样。`tinymce-resources.js` 将发行包中的主题、插件等资源与 [TinyMCE 8 社区简体中文语言包](https://www.tiny.cloud/get-tiny/language-packages/)合并。
