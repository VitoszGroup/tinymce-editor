(() => {
  'use strict';

  const field = document.querySelector('#editor');
  const status = document.querySelector('#status');
  const nameLabel = document.querySelector('#document-name');
  const open = document.querySelector('#open');
  const fileInput = document.querySelector('#open-file');
  const preview = document.querySelector('#preview');
  const previewDialog = document.querySelector('#preview-dialog');
  const previewFrame = document.querySelector('#preview-frame');
  const download = document.querySelector('#download');
  const draftKey = 'tinymce-draft:' + location.pathname.replace(/index\.html$/, '').replace(/\/$/, '');
  const defaultCss = 'body { margin: 16px; font: 16px/1.65 system-ui, "Microsoft YaHei", sans-serif; }';
  const bodyAttributes = ['id', 'class', 'style', 'dir'];
  let stored = null;
  let canSave = true;

  try {
    stored = localStorage.getItem(draftKey);
  } catch {
    canSave = false;
  }

  function restoreDraft(raw) {
    const blank = { version: 1, filename: '', title: '文档', lang: 'zh-CN', attrs: {}, styles: [], html: '' };
    if (!raw) return blank;

    try {
      const parsed = JSON.parse(raw);
      if (parsed?.version === 1 && typeof parsed.html === 'string') return { ...blank, ...parsed };
    } catch {
      // Earlier versions stored the HTML body directly.
    }
    return { ...blank, html: raw };
  }

  let current = restoreDraft(stored);
  field.value = current.html;

  function showStatus(message) {
    status.textContent = message;
  }

  function reportLoadError(error) {
    showStatus('编辑器载入失败，请刷新页面重试。');
    console.error(error);
  }

  function saveDraft(editor, message) {
    if (!canSave) return;
    const value = JSON.stringify({ ...current, html: editor.getContent() });
    if (value === stored) return;

    try {
      localStorage.setItem(draftKey, value);
      stored = value;
      showStatus(message || '草稿已保存到此浏览器');
    } catch {
      showStatus('无法保存草稿，请下载 HTML 保留内容。');
    }
  }

  function decodeFile(bytes) {
    const decoder = new TextDecoder();
    if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
    if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
    if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) return decoder.decode(bytes);

    const header = decoder.decode(bytes.subarray(0, 4096));
    const charset = header.match(/<meta\b[^>]*\bcharset\s*=\s*['"]?\s*([\w-]+)/i)?.[1];
    if (charset) {
      try {
        return new TextDecoder(charset).decode(bytes);
      } catch {
        // Decode as UTF-8 if the declared encoding is unsupported.
      }
    }
    return decoder.decode(bytes);
  }

  function readBodyAttributes(body) {
    return Object.fromEntries(bodyAttributes.map(attr => [attr, body.getAttribute(attr) || '']));
  }

  function parseDocument(text, filename) {
    const next = restoreDraft(null);
    next.filename = filename;
    next.title = filename.replace(/\.(?:html?|txt)$/i, '');

    if (/\.txt$/i.test(filename)) {
      const pre = document.createElement('pre');
      pre.textContent = text;
      next.html = pre.outerHTML;
      return next;
    }

    const parsed = new DOMParser().parseFromString(text, 'text/html');
    next.title = parsed.title || next.title;
    next.lang = parsed.documentElement.lang || next.lang;
    next.attrs = readBodyAttributes(parsed.body);
    for (const sheet of parsed.querySelectorAll('style, link[rel~="stylesheet"][href]')) {
      const media = sheet.getAttribute('media') || '';
      if (sheet.localName === 'style') {
        next.styles.push({ css: sheet.textContent, media });
      } else {
        const href = sheet.getAttribute('href');
        try {
          if (['https:', 'http:'].includes(new URL(href, location.href).protocol)) {
            next.styles.push({ href, media });
          }
        } catch {
          // Ignore invalid stylesheet URLs.
        }
      }
      sheet.remove();
    }
    next.html = parsed.body.innerHTML;
    return next;
  }

  function applyPresentation(doc, model, editorAttrs = null) {
    doc.documentElement.lang = model.lang;
    for (const attr of bodyAttributes) {
      const value = attr === 'class'
        ? [editorAttrs?.class, model.attrs.class].filter(Boolean).join(' ')
        : model.attrs[attr] || editorAttrs?.[attr];
      if (value) doc.body.setAttribute(attr, value);
      else doc.body.removeAttribute(attr);
    }

    doc.head.querySelectorAll('[data-imported-style]').forEach(node => node.remove());
    for (const sheet of model.styles) {
      let element;
      if (typeof sheet.css === 'string') {
        element = doc.createElement('style');
        element.textContent = sheet.css;
      } else {
        element = doc.createElement('link');
        element.rel = 'stylesheet';
        element.setAttribute('href', sheet.href);
      }
      if (sheet.media) element.media = sheet.media;
      if (editorAttrs) element.setAttribute('data-imported-style', '');
      doc.head.append(element);
    }
  }

  function serializeDocument(editor) {
    const doc = document.implementation.createHTMLDocument(current.title);
    doc.head.querySelector('meta[charset]')?.remove();
    const charset = doc.createElement('meta');
    charset.setAttribute('charset', 'utf-8');
    const viewport = doc.createElement('meta');
    viewport.name = 'viewport';
    viewport.content = 'width=device-width, initial-scale=1';
    const style = doc.createElement('style');
    style.textContent = defaultCss;
    doc.head.prepend(charset, viewport);
    doc.head.append(style);
    doc.body.innerHTML = editor.getContent();
    applyPresentation(doc, current);
    return '<!doctype html>\n' + doc.documentElement.outerHTML + '\n';
  }

  function showPreview(editor) {
    previewFrame.srcdoc = serializeDocument(editor);
    previewDialog.showModal();
  }

  function downloadHtml(editor) {
    const html = serializeDocument(editor);
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = current.filename.replace(/\.txt$/i, '.html') || 'tinymce-document.html';
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function showFilename() {
    nameLabel.textContent = current.filename || '未命名文档';
    nameLabel.title = current.filename;
  }

  async function openFile(editor, editorAttrs) {
    const file = fileInput.files[0];
    if (!file) return;

    if (!/\.(?:html?|txt)$/i.test(file.name)) {
      showStatus('请选择 HTML、HTM 或 TXT 文件。');
      return;
    }

    open.disabled = true;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const next = parseDocument(decodeFile(bytes), file.name);
      if (editor.isDirty() && !window.confirm('打开文件会替换正在编辑的文档。继续打开？')) return;

      current = next;
      applyPresentation(editor.getDoc(), current, editorAttrs);
      editor.resetContent(current.html);
      showFilename();
      showStatus('文件已打开，可以直接编辑。');
      saveDraft(editor, '文件已打开，草稿已保存到此浏览器。');
      editor.focus();
    } catch (error) {
      showStatus('无法打开这个文件，请重新选择。');
      console.error(error);
    } finally {
      open.disabled = false;
    }
  }

  if (!window.tinymce) {
    reportLoadError(new Error('TinyMCE could not be loaded'));
    return;
  }

  tinymce.init({
    target: field,
    license_key: 'gpl',
    plugins: 'advlist autolink charmap code codesample fullscreen help image link lists preview searchreplace table visualblocks wordcount',
    toolbar: 'undo redo | blocks | bold italic underline | forecolor | alignleft aligncenter alignright | bullist numlist | link image table | code fullscreen',
    toolbar_mode: 'sliding',
    height: Math.max(470, Math.min(820, window.innerHeight - 218)),
    min_height: 380,
    convert_urls: false,
    promotion: false,
    language: 'zh-CN',
    invalid_elements: 'script,noscript,iframe,object,embed,style,link,meta,base',
    content_css: false,
    content_style: defaultCss
  }).then(([editor]) => {
    if (!editor || !editor.initialized) throw new Error('TinyMCE did not initialize');

    const editorAttrs = readBodyAttributes(editor.getBody());
    applyPresentation(editor.getDoc(), current, editorAttrs);
    showFilename();

    let saveTimer;
    editor.on('input change Undo Redo', () => {
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(() => saveDraft(editor), 300);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') saveDraft(editor);
    });
    open.addEventListener('click', () => {
      fileInput.value = '';
      fileInput.click();
    });
    fileInput.addEventListener('change', () => openFile(editor, editorAttrs));
    preview.addEventListener('click', () => showPreview(editor));
    previewDialog.addEventListener('close', () => previewFrame.removeAttribute('srcdoc'));
    editor.addCommand('mcePreview', () => showPreview(editor));
    download.addEventListener('click', () => {
      downloadHtml(editor);
      editor.setDirty(false);
    });
    open.disabled = false;
    preview.disabled = false;
    download.disabled = false;
    showStatus(canSave
      ? (current.html || current.filename ? '已恢复此浏览器上的草稿' : '草稿会自动保存在此浏览器')
      : '此浏览器无法保存草稿，请下载 HTML 保留内容。');
  }).catch(reportLoadError);
})();
