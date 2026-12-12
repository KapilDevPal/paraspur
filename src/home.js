/**
 * Home page: today's mandi prices for Gonda district (data.gov.in / Agmarknet).
 * Shows only live data. If the feed fails we say so instead of showing the
 * built-in sample prices from mandi-api.js, which would look like real rates.
 */
import { fetchMandiBhav } from './mandi-api.js';
import { esc } from './html.js';

const PREFERRED = ['wheat', 'paddy', 'rice', 'mustard', 'potato', 'onion', 'tomato', 'maize', 'gram', 'arhar'];
const rank = (name) => {
  const i = PREFERRED.findIndex((p) => name.toLowerCase().includes(p));
  return i === -1 ? PREFERRED.length : i;
};
const rupees = (n) => `₹${n.toLocaleString('en-IN')}`;

async function showMandi() {
  const box = document.getElementById('home-mandi');
  const note = document.getElementById('home-mandi-note');
  if (!box) return;

  const res = await fetchMandiBhav({ district: 'Gonda', limit: 100 });
  // Firewood is traded in mandis too, but it's not what farmers look up here.
  const records = res.success ? res.records.filter((r) => r.modalPrice > 0 && !/wood/i.test(r.commodity)) : [];

  if (!records.length) {
    box.innerHTML = `<p class="text-sm text-slate-600">Today's prices could not be loaded. <span lang="hi">आज के भाव अभी उपलब्ध नहीं हैं।</span></p>`;
    note.textContent = 'Please check the full mandi page.';
    return;
  }

  // One row per crop: its first (latest) record, crops farmers ask about first.
  const byCrop = new Map();
  for (const r of records) if (!byCrop.has(r.commodity)) byCrop.set(r.commodity, r);
  const rows = [...byCrop.values()].sort((a, b) => rank(a.commodity) - rank(b.commodity)).slice(0, 5);

  box.innerHTML = rows.map((r) => `
    <div class="flex items-center justify-between gap-3 py-1.5 border-b border-slate-100 last:border-none">
      <span class="min-w-0">
        <span class="block text-sm font-bold text-slate-800 truncate">${esc(r.commodity)}${r.commodityHindi ? ` <span class="font-semibold text-slate-500" lang="hi">${esc(r.commodityHindi)}</span>` : ''}</span>
        <span class="block text-[11px] text-slate-400 truncate">${esc(r.market)}</span>
      </span>
      <span class="shrink-0 text-sm font-black text-secondary-800">${rupees(r.modalPrice)} <span class="text-[11px] font-semibold text-slate-500" lang="hi">/ क्विंटल</span></span>
    </div>`).join('');
  const date = rows[0].arrivalDate;
  note.textContent = `Modal price, ${date ? `arrivals on ${date}, ` : ''}from data.gov.in (Agmarknet).`;
}

showMandi();
