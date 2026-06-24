import { parseMarkdown, updatePreview } from './markdown.js';
import { processImageToWebP } from './image.js';
import { publishPost } from './publisher.js';

const titleEl = document.getElementById('title');
const contentEl = document.getElementById('content');
const previewEl = document.getElementById('preview');
const statusEl = document.getElementById('status');
const btnImage = document.getElementById('btn-image');
const btnImport = document.getElementById('btn-import');
const btnPreview = document.getElementById('btn-preview');
const btnPublish = document.getElementById('btn-publish');
const fileImage = document.getElementById('file-image');
const fileWord = document.getElementById('file-word');

let currentImageBlob = null;
let autoSaveTimer = null;

function setStatus(msg) {
  statusEl.textContent = msg;
  setTimeout(() => { statusEl.textContent = 'Listo'; }, 3000);
}

function autoSave() {
  const draft = {
    title: titleEl.value,
    content: contentEl.value,
    savedAt: Date.now()
  };
  localStorage.setItem('makeablog-draft', JSON.stringify(draft));
  setStatus('Borrador guardado');
}

function loadDraft() {
  const draft = localStorage.getItem('makeablog-draft');
  if (draft) {
    const { title, content } = JSON.parse(draft);
    titleEl.value = title || '';
    contentEl.value = content || '';
    updatePreview(content || '', previewEl);
  }
}

contentEl.addEventListener('input', () => {
  updatePreview(contentEl.value, previewEl);
  clearTimeout(autoSaveTimer);
  autoSaveTimer = setTimeout(autoSave, 30000);
});

titleEl.addEventListener('input', () => {
  clearTimeout(autoSaveTimer);
  autoSaveTimer = setTimeout(autoSave, 30000);
});

btnImage.addEventListener('click', () => fileImage.click());
fileImage.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    setStatus('Procesando imagen...');
    currentImageBlob = await processImageToWebP(file);
    setStatus('Imagen lista');
  } catch (err) {
    setStatus('Error: ' + err.message);
  }
});

btnImport.addEventListener('click', () => fileWord.click());
fileWord.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    setStatus('Importando Word...');
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.convertToHtml({ arrayBuffer });
    const md = result.value
      .replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1\n\n')
      .replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1\n\n')
      .replace(/<h3[^>]*>(.*?)<\/h3>/gi, '### $1\n\n')
      .replace(/<strong>(.*?)<\/strong>/gi, '**$1**')
      .replace(/<em>(.*?)<\/em>/gi, '*$1*')
      .replace(/<a[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/gi, '[$2]($1)')
      .replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&nbsp;/g, ' ');
    contentEl.value = md;
    updatePreview(md, previewEl);
    setStatus('Word importado');
  } catch (err) {
    setStatus('Error importando: ' + err.message);
  }
});

btnPreview.addEventListener('click', () => {
  updatePreview(contentEl.value, previewEl);
});

btnPublish.addEventListener('click', async () => {
  const title = titleEl.value.trim();
  const content = contentEl.value.trim();

  if (!title || !content) {
    setStatus('Título y contenido requeridos');
    return;
  }

  setStatus('Publicando...');
  btnPublish.disabled = true;

  try {
    const result = await publishPost(title, content, currentImageBlob);
    setStatus('Publicado: ' + result.slug);
    localStorage.removeItem('makeablog-draft');
    currentImageBlob = null;
  } catch (err) {
    setStatus('Error: ' + err.message);
  } finally {
    btnPublish.disabled = false;
  }
});

loadDraft();
