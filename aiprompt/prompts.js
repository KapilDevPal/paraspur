/**
 * /aiprompt/: AI photo prompts from the public Prompt AI API, laid out like the
 * Trending AI Prompt app. The gallery itself is src/content-app.js; this file
 * adds what only prompts have: the prompt text with Copy, "Open ChatGPT" links,
 * the app bar and the install popup.
 */
import { copyText } from '../src/content-api.js';
import { promptCard, promptDescription, PROMPT_BASE } from '../src/content-cards.js';
import { startContentApp } from '../src/content-app.js';
import { startInstallPopup } from '../src/app-install-popup.js';
import { promptTracker as tracker } from '../src/content-track.js';

const $ = (id) => document.getElementById(id);
const TOOL_LINKS = {
  chatgpt: ['ChatGPT', 'https://chatgpt.com/'],
  gemini: ['Gemini', 'https://gemini.google.com/'],
  midjourney: ['Midjourney', 'https://www.midjourney.com/'],
  sora: ['Sora', 'https://sora.chatgpt.com/'],
};

/** "ChatGPT, Gemini" → [["ChatGPT", url], ["Gemini", url]]; ChatGPT and Gemini when none is known. */
function toolsFor(text) {
  const found = String(text || '').split(/,|\/|\||&|\band\b/i).map((t) => TOOL_LINKS[t.trim().toLowerCase()]).filter(Boolean);
  return found.length ? [...new Map(found.map((t) => [t[0], t])).values()] : [TOOL_LINKS.chatgpt, TOOL_LINKS.gemini];
}

const app = startContentApp({
  app: 'prompt_ai',
  listKey: 'prompts',
  oneKey: 'prompt',
  countKey: 'prompts_count',
  base: PROMPT_BASE,
  fallbackSlug: 'ai-prompt',
  noun: ['prompt', 'prompts'],
  Nouns: 'Prompts',
  card: promptCard,
  tracker,
  shareSuffix: 'AI Photo Prompt',
  moreFit: 'object-contain',
  categoryLine: (p) => [p.category?.name, p.ai_tool && `Works with ${p.ai_tool}`].filter(Boolean).join(' · '),
  description: promptDescription,
  fillExtra(p) {
    $('dialog-prompt').textContent = p.prompt;
    $('dialog-tools').innerHTML = toolsFor(p.ai_tool)
      .map(([name, href]) => `<a href="${href}" target="_blank" rel="noopener" class="h-10 px-4 inline-flex items-center rounded-full border border-[#E3DBF7] bg-white text-[13.5px] font-bold text-[#3A0CA3] hover:bg-[#F1EDFB]">Open ${name} ↗</a>`)
      .join('');
  },
});

// ---------------------------------------------------------------- copy

async function copyPrompt(prompt) {
  const ok = await copyText(prompt.prompt);
  const buttons = document.querySelectorAll('[data-copy-current]');
  // Same feedback as the app: green with a tick.
  buttons.forEach((b) => {
    b.dataset.label ||= b.textContent;
    b.textContent = ok ? '✓ Copied' : 'Copy failed';
    const main = b.id === 'dialog-copy';
    b.classList.toggle('!bg-[#11805B]', ok && main);
    b.classList.toggle('!bg-[#E3F5EC]', ok && !main);
    b.classList.toggle('!text-[#11805B]', ok && !main);
  });
  if (ok) {
    tracker.track('copy', prompt.id);
    window.gtag?.('event', 'copy_prompt', { item: prompt.id });
  }
  clearTimeout(copyPrompt.timer);
  copyPrompt.timer = setTimeout(() => buttons.forEach((b) => {
    b.textContent = b.dataset.label;
    b.classList.remove('!bg-[#11805B]', '!bg-[#E3F5EC]', '!text-[#11805B]');
  }), 1800);
}
document.querySelectorAll('[data-copy-current]').forEach((b) => b.addEventListener('click', () => app.current() && copyPrompt(app.current())));

// ---------------------------------------------------------------- get the app

(function appBar() {
  const IOS_LIVE = false; // true once the App Store listing (id 6846507397) is live
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua);
  const bar = $('app-bar');
  if (ios && !IOS_LIVE) return bar.classList.add('hidden'); // nothing to install yet
  const showIos = IOS_LIVE && !android;
  bar.querySelector('[data-store="android"]').classList.toggle('hidden', ios);
  bar.querySelector('[data-store="ios"]').classList.toggle('hidden', !showIos);
  bar.querySelector('[data-store="ios"]').classList.toggle('inline-flex', showIos);
})();

// Phones: invite to install the app (once every few days).
startInstallPopup();
