/** /aiprompt/: AI photo prompts from the public Prompt AI API. */
import { copyText, esc, safeUrl, shareLink } from '../src/content-api.js';
import { startGallery } from '../src/content-gallery.js';

const $ = (id) => document.getElementById(id);
const TOOL_LINKS = {
  chatgpt: ['ChatGPT', 'https://chatgpt.com/'],
  gemini: ['Gemini', 'https://gemini.google.com/'],
  midjourney: ['Midjourney', 'https://www.midjourney.com/'],
  sora: ['Sora', 'https://sora.chatgpt.com/'],
};
/** First known tool in e.g. "ChatGPT, Gemini" → ["ChatGPT", url], or null. */
const firstTool = (tools) =>
  String(tools || '')
    .split(/,|\/|\||&|\band\b/i)
    .map((t) => TOOL_LINKS[t.trim().toLowerCase()])
    .find(Boolean) || null;
const prompts = new Map();
let current = null;

function card(p) {
  prompts.set(p.id, p);
  const thumb = safeUrl(p.thumbnail_url);
  return `
    <article data-open="${esc(p.id)}" class="group cursor-pointer bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition flex flex-col">
      <div class="aspect-[4/3] bg-slate-100 overflow-hidden">
        ${thumb ? `<img src="${esc(thumb)}" alt="${esc(p.title)}" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition duration-300">` : ''}
      </div>
      <div class="p-4 flex flex-col flex-1">
        <div class="flex items-center justify-between gap-2">
          <p class="text-[11px] font-bold uppercase tracking-wider text-[#7209B7] truncate">${esc(p.category?.name || 'Prompt')}</p>
          ${p.ai_tool ? `<span class="shrink-0 px-2 py-0.5 bg-indigo-50 text-[#3A0CA3] text-[11px] font-bold rounded-full">${esc(p.ai_tool)}</span>` : ''}
        </div>
        <h3 class="text-base font-bold text-slate-900 mt-1">${esc(p.title)}</h3>
        <p class="text-sm text-slate-600 mt-2 line-clamp-3 flex-1">${esc(p.prompt)}</p>
        <div class="flex gap-2 mt-4">
          <button type="button" data-no-open data-copy="${esc(p.id)}" class="flex-1 h-10 bg-[#3A0CA3] text-white text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-[#2B1A6B] transition">Copy</button>
          <button type="button" class="h-10 px-4 border border-slate-200 text-xs font-bold uppercase tracking-wider rounded-xl hover:border-[#3A0CA3] transition">View</button>
        </div>
      </div>
    </article>`;
}

async function copyPrompt(prompt, button) {
  const ok = await copyText(prompt.prompt);
  const label = button.textContent;
  button.textContent = ok ? 'Copied ✓' : 'Copy failed';
  setTimeout(() => { button.textContent = label; }, 1800);
}

$('item-grid').addEventListener('click', (event) => {
  const button = event.target.closest('[data-copy]');
  if (!button) return;
  const prompt = prompts.get(button.dataset.copy);
  if (prompt) copyPrompt(prompt, button);
});

function fillDialog(p) {
  current = p;
  prompts.set(p.id, p);
  $('dialog-image').src = safeUrl(p.image_url);
  $('dialog-image').alt = p.title;
  $('dialog-title').textContent = p.title;
  $('dialog-category').textContent = [p.category?.name, p.ai_tool && `Works with ${p.ai_tool}`].filter(Boolean).join(' · ');
  $('dialog-description').textContent = p.description || '';
  $('dialog-prompt').textContent = p.prompt;
  const tool = firstTool(p.ai_tool);
  $('dialog-tool').classList.toggle('hidden', !tool);
  $('dialog-tool').href = tool ? tool[1] : '#';
  $('dialog-tool').textContent = tool ? `Open ${tool[0]}` : '';
  $('dialog-note').classList.add('hidden');
}

$('dialog-copy').addEventListener('click', (event) => current && copyPrompt(current, event.currentTarget));

$('dialog-share').addEventListener('click', async () => {
  if (!current) return;
  const result = await shareLink(`${current.title} – AI Photo Prompt`, location.href);
  if (result === 'copied') {
    $('dialog-note').textContent = 'Link copied. Paste it in WhatsApp to share.';
    $('dialog-note').classList.remove('hidden');
  }
});

startGallery({
  listPath: '/prompt_ai/prompts',
  categoriesPath: '/prompt_ai/categories',
  listKey: 'prompts',
  oneKey: 'prompt',
  countKey: 'prompts_count',
  chipColors: { active: 'bg-[#3A0CA3] text-white border-[#3A0CA3]' },
  card,
  fillDialog,
  emptyText: 'New prompts are being added. Please check back soon.',
});
