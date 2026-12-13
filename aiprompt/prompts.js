/** /aiprompt/: AI photo prompts from the public Prompt AI API. */
import { copyText, safeUrl, shareLink } from '../src/content-api.js';
import { startGallery } from '../src/content-gallery.js';
import { promptCard, itemPath, PROMPT_BASE } from '../src/content-cards.js';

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
  return promptCard(p);
}

async function copyPrompt(prompt, button) {
  const ok = await copyText(prompt.prompt);
  const label = button.dataset.label || (button.dataset.label = button.textContent);
  // Same feedback as the app: the button turns green with a tick.
  const done = ['!bg-[#E3F5EC]', '!text-[#13865A]', '!border-[#13865A]'];
  button.textContent = ok ? '✓ Copied' : 'Copy failed';
  if (ok) button.classList.add(...done);
  if (ok) window.gtag?.('event', 'copy_prompt', { item: prompt.id });
  setTimeout(() => { button.textContent = label; button.classList.remove(...done); }, 1800);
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
  const result = await shareLink(`${current.title} – AI Photo Prompt`, location.origin + itemPath(PROMPT_BASE, current, 'ai-prompt'));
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
  allLabel: 'Trending prompts',
  noun: ['prompt', 'prompts'],
  card,
  fillDialog,
  emptyText: 'New prompts are being added. Please check back soon.',
});
