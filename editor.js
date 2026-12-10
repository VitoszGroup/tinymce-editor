(() => {
  'use strict';

  const field = document.querySelector('#editor');
  const status = document.querySelector('#status');
  const download = document.querySelector('#download');
  const draftKey = `tinymce-draft:${location.pathname.replace(/(?:index\.html)?$/, '').replace(/\/$/, '')}`;
  let draft = null;
  let canSave = true;

  try {
    draft = localStorage.getItem(draftKey);
  } catch {
    canSave = false;
  }

  if (draft !== null) field.value = draft;

  function showStatus(message) {
    status.textContent = message;
  }

  function reportLoadError(error) {
    showStatus('编辑器载入失败，请刷新页面重试。');
    console.error(error);
  }

  function saveDraft(editor) {
    if (!canSave) return;
    const content = editor.getContent();
    if (content === draft) return;

    try {
      localStorage.setItem(draftKey, content);
      draft = content;
      showStatus('草稿已保存到此浏览器');
    } catch {
      showStatus('无法保存草稿，请下载 HTML 保留内容。');
    }
  }

  function downloadHtml(editor) {
    const html = [
      '<!doctype html>',
      '<html lang="zh-CN">',
      '<head><meta charset="utf-8"><title>文档</title></head>',
      '<body>',
      editor.getContent(),
      '</body>',
      '</html>'
    ].join('\n');
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'tinymce-document.html';
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  if (!window.tinymce) {
    reportLoadError(new Error('TinyMCE could not be loaded'));
    return;
  }

  tinymce.init({
    target: field,
    license_key: 'gpl',
    plugins: 'advlist autolink charmap code codesample fullscreen help image link lists preview searchreplace table visualblocks wordcount',
    toolbar: 'undo redo | blocks | bold italic underline | forecolor | alignleft aligncenter alignright | bullist numlist | link image table | code preview fullscreen',
    toolbar_mode: 'sliding',
    height: Math.max(470, Math.min(820, window.innerHeight - 218)),
    min_height: 380,
    convert_urls: false,
    promotion: false,
    language: 'zh-CN',
    content_style: 'body { font: 16px/1.65 system-ui, "Microsoft YaHei", sans-serif; padding-inline: 8px; }'
  }).then(([editor]) => {
    if (!editor || !editor.initialized) throw new Error('TinyMCE did not initialize');

    let saveTimer;
    editor.on('input change Undo Redo', () => {
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(() => saveDraft(editor), 300);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') saveDraft(editor);
    });
    download.addEventListener('click', () => downloadHtml(editor));
    download.disabled = false;
    showStatus(canSave
      ? (draft ? '已恢复此浏览器上的草稿' : '草稿会自动保存在此浏览器')
      : '此浏览器无法保存草稿，请下载 HTML 保留内容。');
  }).catch(reportLoadError);
})();
