/**
 * Mehendi admin panel (web). Same Firestore + Cloud Functions as the app.
 *
 * Security: this page only HIDES screens from non-admins. Every write is
 * enforced server-side by firestore.rules (request.auth.token.admin == true)
 * and by the Cloud Functions, exactly like the in-app admin dashboard.
 */
import {
  GoogleAuthProvider,
  getIdTokenResult,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

import { auth, buildKeywords, db, esc, functions, parseYouTubeId, safeUrl } from './firebase.js';

const $ = (id) => document.getElementById(id);
const TUTORIAL_CATEGORIES = ['beginner', 'bridal', 'arabic', 'simple', 'advanced'];
const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'];
const TABS = [
  ['designs', 'Designs'],
  ['tutorials', 'Tutorials'],
  ['categories', 'Categories'],
  ['submissions', 'Submissions'],
  ['reports', 'Reports'],
];

let currentTab = 'designs';
let categories = []; // [{id, name, ...}]

// ---------------------------------------------------------------- helpers
function toast(message, isError = false) {
  const el = $('toast');
  el.textContent = message;
  el.classList.toggle('bg-red-800', isError);
  el.classList.toggle('bg-[#4A1620]', !isError);
  el.classList.remove('hidden');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.add('hidden'), isError ? 6000 : 3000);
}

function errorText(error) {
  const code = error?.code ?? '';
  if (code.includes('permission-denied')) return 'Permission denied. Is this account an admin, and are the security rules deployed?';
  if (code.startsWith('functions/') && !code.endsWith('invalid-argument') && !code.endsWith('failed-precondition')) {
    return 'Cloud Functions are not available. They need the Blaze plan and `firebase deploy --only functions`.';
  }
  if (code.includes('failed-precondition') && /index/i.test(error?.message ?? '')) return 'A Firestore index is still building. Try again in a few minutes.';
  return error?.message || 'Something went wrong.';
}

const btn = (label, attrs = '', tone = 'plain') => {
  const look = {
    plain: 'border border-slate-200 hover:border-[#651F2B]',
    primary: 'bg-[#651F2B] text-white hover:bg-[#4A1620]',
    danger: 'border border-red-200 text-red-700 hover:bg-red-50',
  }[tone];
  return `<button type="button" class="h-9 px-3 rounded-xl text-xs font-bold ${look}" ${attrs}>${esc(label)}</button>`;
};

const pill = (text, tone) =>
  `<span class="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
    tone === 'ok' ? 'bg-green-100 text-green-800' : tone === 'warn' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
  }">${esc(text)}</span>`;

const categoryName = (id) => categories.find((c) => c.id === id)?.name ?? id;

function setPanel(html) {
  $('panel').innerHTML = html;
}

// ---------------------------------------------------------------- editor dialog
/**
 * fields: [{ name, label, type: 'text'|'textarea'|'url'|'number'|'select'|'checkbox', value, options, required, max, hint }]
 * onSave(values) -> Promise. Dialog stays open (with the error) if it throws.
 */
function openEditor(title, fields, onSave) {
  $('editor-title').textContent = title;
  $('editor-error').classList.add('hidden');
  $('editor-fields').innerHTML = fields
    .map((f) => {
      const id = `f-${f.name}`;
      const label = `<label for="${id}" class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">${esc(f.label)}</label>`;
      const hint = f.hint ? `<p class="text-[11px] text-slate-400 mt-1">${esc(f.hint)}</p>` : '';
      const common = `id="${id}" name="${f.name}" ${f.required ? 'required' : ''} ${f.max ? `maxlength="${f.max}"` : ''}`;
      const input = 'w-full px-3 border border-slate-200 rounded-xl text-sm';
      if (f.type === 'checkbox') {
        return `<label class="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" ${common} ${f.value ? 'checked' : ''}> ${esc(f.label)}</label>`;
      }
      if (f.type === 'textarea') {
        return `<div>${label}<textarea ${common} rows="3" class="${input} py-2">${esc(f.value ?? '')}</textarea>${hint}</div>`;
      }
      if (f.type === 'select') {
        const opts = f.options.map(([v, l]) => `<option value="${esc(v)}" ${String(f.value) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('');
        return `<div>${label}<select ${common} class="${input} h-10 bg-white">${opts}</select>${hint}</div>`;
      }
      const type = f.type === 'number' ? 'number' : f.type === 'url' ? 'url' : 'text';
      return `<div>${label}<input type="${type}" ${common} value="${esc(f.value ?? '')}" class="${input} h-10" ${f.type === 'number' ? 'step="1"' : ''}>${hint}</div>`;
    })
    .join('');

  const form = $('editor-form');
  form.onsubmit = async (event) => {
    event.preventDefault();
    const values = {};
    for (const f of fields) {
      const el = form.elements[f.name];
      values[f.name] = f.type === 'checkbox' ? el.checked : f.type === 'number' ? Number.parseInt(el.value, 10) : el.value.trim();
    }
    $('editor-save').disabled = true;
    try {
      await onSave(values);
      $('editor').close();
      toast('Saved');
      render();
    } catch (error) {
      $('editor-error').textContent = errorText(error);
      $('editor-error').classList.remove('hidden');
    } finally {
      $('editor-save').disabled = false;
    }
  };
  $('editor-cancel').onclick = () => $('editor').close();
  $('editor').showModal();
}

// ---------------------------------------------------------------- data
async function loadCategories() {
  const snap = await getDocs(query(collection(db, 'categories'), orderBy('order', 'asc')));
  categories = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// ---------------------------------------------------------------- designs
async function renderDesigns() {
  await loadCategories();
  const snap = await getDocs(query(collection(db, 'designs'), orderBy('createdAt', 'desc'), limit(100)));
  const designs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const rows = designs
    .map(
      (d) => `
      <tr class="border-t border-slate-100">
        <td class="p-2"><img src="${safeUrl(d.thumbnailUrl || d.imageUrl)}" alt="" class="w-14 h-16 object-cover rounded-lg bg-slate-100"></td>
        <td class="p-2"><p class="font-bold text-slate-900">${esc(d.title)}</p><p class="text-xs text-slate-500">${esc(categoryName(d.categoryId))}${d.authorName ? ` · by ${esc(d.authorName)}` : ''}</p></td>
        <td class="p-2 space-x-1">${pill(d.status, d.status === 'published' ? 'ok' : '')}${d.isFeatured ? pill('featured', 'warn') : ''}${d.isEditorsChoice ? pill("editor's choice", 'warn') : ''}</td>
        <td class="p-2 text-xs text-slate-500 whitespace-nowrap">${Number(d.views) || 0} views · ${Number(d.downloads) || 0} saves</td>
        <td class="p-2 text-right whitespace-nowrap space-x-1">${btn('Edit', `data-edit="${esc(d.id)}"`)}${btn('Delete', `data-delete="${esc(d.id)}"`, 'danger')}</td>
      </tr>`,
    )
    .join('');
  setPanel(`
    <div class="flex items-center justify-between mb-4">
      <p class="text-sm text-slate-500">Newest 100 designs (all statuses)</p>
      ${btn('New design', 'data-new', 'primary')}
    </div>
    <div class="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
      <table class="w-full text-sm">${rows || '<tr><td class="p-6 text-center text-slate-500">No designs yet.</td></tr>'}</table>
    </div>`);

  $('panel').onclick = async (event) => {
    const t = event.target.closest('button');
    if (!t) return;
    if (t.hasAttribute('data-new')) editDesign(null);
    if (t.dataset.edit) editDesign(designs.find((d) => d.id === t.dataset.edit));
    if (t.dataset.delete && confirm('Delete this design for everyone? This cannot be undone.')) {
      try {
        await deleteDoc(doc(db, 'designs', t.dataset.delete));
        toast('Design deleted');
        render();
      } catch (error) {
        toast(errorText(error), true);
      }
    }
  };
}

function editDesign(design) {
  if (!categories.length) {
    toast('Add a category first (Categories tab).', true);
    return;
  }
  openEditor(
    design ? 'Edit design' : 'New design',
    [
      { name: 'title', label: 'Title', type: 'text', value: design?.title, required: true, max: 80 },
      { name: 'description', label: 'Description', type: 'textarea', value: design?.description, max: 500 },
      { name: 'categoryId', label: 'Category', type: 'select', value: design?.categoryId, options: categories.map((c) => [c.id, c.name]) },
      {
        name: 'imageUrl', label: 'Image URL', type: 'url', value: design?.imageUrl, required: true,
        hint: 'https link to the full image. Image upload needs Cloud Storage (Blaze plan); until then host the image (e.g. Firebase Hosting) and paste its link.',
      },
      { name: 'thumbnailUrl', label: 'Thumbnail URL (optional)', type: 'url', value: design?.thumbnailUrl === design?.imageUrl ? '' : design?.thumbnailUrl, hint: 'Smaller image for lists. Leave empty to use the image URL.' },
      { name: 'status', label: 'Status', type: 'select', value: design?.status ?? 'published', options: [['published', 'Published'], ['unpublished', 'Unpublished (hidden)']] },
      { name: 'isFeatured', label: 'Featured on Home', type: 'checkbox', value: design?.isFeatured },
      { name: 'isEditorsChoice', label: "Editor's choice", type: 'checkbox', value: design?.isEditorsChoice },
    ],
    async (v) => {
      if (!/^https:\/\//.test(v.imageUrl)) throw new Error('Image URL must start with https://');
      if (v.thumbnailUrl && !/^https:\/\//.test(v.thumbnailUrl)) throw new Error('Thumbnail URL must start with https://');
      const payload = {
        title: v.title,
        description: v.description,
        categoryId: v.categoryId,
        imageUrl: v.imageUrl,
        thumbnailUrl: v.thumbnailUrl || v.imageUrl,
        status: v.status,
        isFeatured: v.isFeatured,
        isEditorsChoice: v.isEditorsChoice,
        keywords: buildKeywords(v.title, v.categoryId, v.description.slice(0, 120)),
        updatedAt: serverTimestamp(),
      };
      if (design) await updateDoc(doc(db, 'designs', design.id), payload);
      else await addDoc(collection(db, 'designs'), { ...payload, views: 0, downloads: 0, createdAt: serverTimestamp() });
    },
  );
}

// ---------------------------------------------------------------- tutorials
async function renderTutorials() {
  const snap = await getDocs(query(collection(db, 'tutorials'), orderBy('order', 'asc')));
  const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const rows = list
    .map(
      (t) => `
      <tr class="border-t border-slate-100">
        <td class="p-2"><img src="https://i.ytimg.com/vi/${esc(t.youtubeId)}/mqdefault.jpg" alt="" class="w-24 rounded-lg bg-slate-100"></td>
        <td class="p-2"><p class="font-bold text-slate-900">${esc(t.title)}</p><p class="text-xs text-slate-500">#${Number(t.order) || 0} · ${esc(t.category)} · ${esc(t.difficulty)} · ${Number(t.durationMinutes) || 0} min</p></td>
        <td class="p-2">${pill(t.status, t.status === 'published' ? 'ok' : '')}</td>
        <td class="p-2 text-right whitespace-nowrap space-x-1">${btn('Edit', `data-edit="${esc(t.id)}"`)}${btn('Delete', `data-delete="${esc(t.id)}"`, 'danger')}</td>
      </tr>`,
    )
    .join('');
  setPanel(`
    <div class="flex items-center justify-between mb-4">
      <p class="text-sm text-slate-500">Free YouTube tutorials, in display order</p>
      ${btn('New tutorial', 'data-new', 'primary')}
    </div>
    <div class="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
      <table class="w-full text-sm">${rows || '<tr><td class="p-6 text-center text-slate-500">No tutorials yet.</td></tr>'}</table>
    </div>`);

  $('panel').onclick = async (event) => {
    const t = event.target.closest('button');
    if (!t) return;
    if (t.hasAttribute('data-new')) editTutorial(null, list.length + 1);
    if (t.dataset.edit) editTutorial(list.find((x) => x.id === t.dataset.edit));
    if (t.dataset.delete && confirm('Delete this tutorial?')) {
      try {
        await deleteDoc(doc(db, 'tutorials', t.dataset.delete));
        toast('Tutorial deleted');
        render();
      } catch (error) {
        toast(errorText(error), true);
      }
    }
  };
}

function editTutorial(tutorial, nextOrder = 1) {
  openEditor(
    tutorial ? 'Edit tutorial' : 'New tutorial',
    [
      { name: 'title', label: 'Title', type: 'text', value: tutorial?.title, required: true, max: 100 },
      { name: 'description', label: 'Description', type: 'textarea', value: tutorial?.description, max: 1000 },
      { name: 'videoUrl', label: 'YouTube link', type: 'text', value: tutorial?.videoUrl, required: true, hint: 'Any YouTube link or the 11-character video id. The video must allow embedding.' },
      { name: 'category', label: 'Category', type: 'select', value: tutorial?.category ?? 'beginner', options: TUTORIAL_CATEGORIES.map((c) => [c, c[0].toUpperCase() + c.slice(1)]) },
      { name: 'difficulty', label: 'Difficulty', type: 'select', value: tutorial?.difficulty ?? 'Beginner', options: DIFFICULTIES.map((d) => [d, d]) },
      { name: 'durationMinutes', label: 'Duration (minutes)', type: 'number', value: tutorial?.durationMinutes ?? 10, required: true },
      { name: 'order', label: 'Order (1 = first)', type: 'number', value: tutorial?.order ?? nextOrder, required: true },
      { name: 'status', label: 'Status', type: 'select', value: tutorial?.status ?? 'published', options: [['published', 'Published'], ['draft', 'Draft (hidden)']] },
    ],
    async (v) => {
      const youtubeId = parseYouTubeId(v.videoUrl);
      if (!youtubeId) throw new Error('That doesn’t look like a YouTube link.');
      if (!(v.durationMinutes > 0)) throw new Error('Duration must be at least 1 minute.');
      if (!Number.isInteger(v.order)) throw new Error('Order must be a whole number.');
      const payload = {
        title: v.title,
        description: v.description,
        category: v.category,
        difficulty: v.difficulty,
        durationMinutes: v.durationMinutes,
        videoUrl: `https://www.youtube.com/watch?v=${youtubeId}`,
        youtubeId,
        thumbnailUrl: `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,
        status: v.status,
        order: v.order,
        updatedAt: serverTimestamp(),
      };
      if (tutorial) await updateDoc(doc(db, 'tutorials', tutorial.id), payload);
      else await addDoc(collection(db, 'tutorials'), { ...payload, createdAt: serverTimestamp() });
    },
  );
}

// ---------------------------------------------------------------- categories
async function renderCategories() {
  await loadCategories();
  const rows = categories
    .map(
      (c) => `
      <tr class="border-t border-slate-100">
        <td class="p-2 text-xs text-slate-400">#${Number(c.order) || 0}</td>
        <td class="p-2"><p class="font-bold text-slate-900">${esc(c.name)}</p><p class="text-xs text-slate-500">${esc(c.id)} · ${esc(c.description ?? '')}</p></td>
        <td class="p-2">${pill(c.isActive ? 'visible' : 'hidden', c.isActive ? 'ok' : '')}</td>
        <td class="p-2 text-right whitespace-nowrap space-x-1">${btn('Edit', `data-edit="${esc(c.id)}"`)}${btn('Delete', `data-delete="${esc(c.id)}"`, 'danger')}</td>
      </tr>`,
    )
    .join('');
  setPanel(`
    <div class="flex items-center justify-between mb-4">
      <p class="text-sm text-slate-500">Design categories. Ids <code>bridal</code> and <code>simple</code> power Home rows in the app.</p>
      ${btn('New category', 'data-new', 'primary')}
    </div>
    <div class="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
      <table class="w-full text-sm">${rows || '<tr><td class="p-6 text-center text-slate-500">No categories. Run the seed script or add one.</td></tr>'}</table>
    </div>`);

  $('panel').onclick = async (event) => {
    const t = event.target.closest('button');
    if (!t) return;
    if (t.hasAttribute('data-new')) editCategory(null);
    if (t.dataset.edit) editCategory(categories.find((c) => c.id === t.dataset.edit));
    if (t.dataset.delete && confirm('Delete this category? Designs in it stay, but lose their category label. Hiding it is usually better.')) {
      try {
        await deleteDoc(doc(db, 'categories', t.dataset.delete));
        toast('Category deleted');
        render();
      } catch (error) {
        toast(errorText(error), true);
      }
    }
  };
}

function editCategory(category) {
  const fields = [
    { name: 'name', label: 'Name', type: 'text', value: category?.name, required: true, max: 40 },
    { name: 'description', label: 'Description', type: 'textarea', value: category?.description, max: 200 },
    { name: 'order', label: 'Order (1 = first)', type: 'number', value: category?.order ?? categories.length + 1, required: true },
    { name: 'isActive', label: 'Visible in the app', type: 'checkbox', value: category ? category.isActive : true },
  ];
  if (!category) fields.unshift({ name: 'id', label: 'Id', type: 'text', required: true, max: 32, hint: 'Lowercase letters, numbers and dashes, e.g. "eid-special". Cannot be changed later.' });
  openEditor(category ? 'Edit category' : 'New category', fields, async (v) => {
    const id = category?.id ?? v.id;
    if (!/^[a-z0-9-]{2,32}$/.test(id)) throw new Error('Id: 2–32 lowercase letters, numbers or dashes.');
    if (!Number.isInteger(v.order)) throw new Error('Order must be a whole number.');
    await setDoc(
      doc(db, 'categories', id),
      { name: v.name, description: v.description, order: v.order, isActive: v.isActive, updatedAt: serverTimestamp() },
      { merge: true },
    );
  });
}

// ---------------------------------------------------------------- submissions
let submissionStatus = 'pending';

async function renderSubmissions() {
  await loadCategories();
  const snap = await getDocs(
    query(collection(db, 'uploads'), where('status', '==', submissionStatus), orderBy('createdAt', 'desc'), limit(50)),
  );
  const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const filters = ['pending', 'approved', 'rejected']
    .map((s) => btn(s[0].toUpperCase() + s.slice(1), `data-status="${s}"`, s === submissionStatus ? 'primary' : 'plain'))
    .join(' ');
  const cards = list
    .map(
      (u) => `
      <article class="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <a href="${safeUrl(u.imageUrl)}" target="_blank" rel="noopener"><img src="${safeUrl(u.thumbnailUrl || u.imageUrl)}" alt="" class="w-full aspect-[4/5] object-cover bg-slate-100"></a>
        <div class="p-3 space-y-1">
          <p class="font-bold text-slate-900">${esc(u.title)}</p>
          <p class="text-xs text-slate-500">${esc(categoryName(u.categoryId))} · by ${esc(u.authorName)}</p>
          ${u.description ? `<p class="text-xs text-slate-600">${esc(u.description)}</p>` : ''}
          ${u.rejectionReason ? `<p class="text-xs text-red-700">Rejected: ${esc(u.rejectionReason)}</p>` : ''}
          ${
            u.status === 'pending'
              ? `<div class="flex gap-1 pt-2">${btn('Approve', `data-approve="${esc(u.id)}"`, 'primary')}${btn('Approve + feature', `data-feature="${esc(u.id)}"`)}${btn('Reject', `data-reject="${esc(u.id)}"`, 'danger')}</div>`
              : ''
          }
        </div>
      </article>`,
    )
    .join('');
  setPanel(`
    <div class="flex gap-2 mb-4">${filters}</div>
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">${cards || '<p class="text-slate-500">Nothing here.</p>'}</div>`);

  $('panel').onclick = async (event) => {
    const t = event.target.closest('button');
    if (!t) return;
    if (t.dataset.status) {
      submissionStatus = t.dataset.status;
      render();
      return;
    }
    const uploadId = t.dataset.approve || t.dataset.feature || t.dataset.reject;
    if (!uploadId) return;
    let payload = { uploadId, action: 'approve', featured: Boolean(t.dataset.feature) };
    if (t.dataset.reject) {
      const reason = prompt('Reason for rejecting (the artist sees this):');
      if (!reason || reason.trim().length < 3) return;
      payload = { uploadId, action: 'reject', reason: reason.trim() };
    }
    t.disabled = true;
    try {
      await httpsCallable(functions, 'moderateSubmission')(payload);
      toast(payload.action === 'approve' ? 'Approved and published' : 'Rejected');
      render();
    } catch (error) {
      toast(errorText(error), true);
      t.disabled = false;
    }
  };
}

// ---------------------------------------------------------------- reports
let reportStatus = 'open';

async function renderReports() {
  const snap = await getDocs(
    query(collection(db, 'reports'), where('status', '==', reportStatus), orderBy('createdAt', 'desc'), limit(100)),
  );
  const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const filters = ['open', 'resolved', 'dismissed']
    .map((s) => btn(s[0].toUpperCase() + s.slice(1), `data-status="${s}"`, s === reportStatus ? 'primary' : 'plain'))
    .join(' ');
  const rows = list
    .map((r) => {
      const actions =
        r.status === 'open'
          ? [
              btn('Dismiss', `data-act="dismiss" data-id="${esc(r.id)}"`),
              r.targetType === 'design' ? btn('Remove design', `data-act="remove_content" data-id="${esc(r.id)}"`, 'danger') : '',
              r.targetType === 'user' ? btn('Suspend user', `data-act="suspend_user" data-id="${esc(r.id)}"`, 'danger') : '',
            ].join(' ')
          : r.targetType === 'user'
            ? btn('Restore user', `data-act="restore_user" data-id="${esc(r.id)}"`)
            : '';
      return `
        <tr class="border-t border-slate-100 align-top">
          <td class="p-3">${pill(r.targetType, 'warn')}</td>
          <td class="p-3"><p class="font-bold text-slate-900">${esc(r.targetLabel || r.targetId)}</p><p class="text-xs text-slate-500">${esc(r.reason)}${r.details ? ` · “${esc(r.details)}”` : ''}</p>${r.resolution ? `<p class="text-xs text-slate-400 mt-1">${esc(r.resolution)}</p>` : ''}</td>
          <td class="p-3 text-right whitespace-nowrap space-x-1">${actions}</td>
        </tr>`;
    })
    .join('');
  setPanel(`
    <div class="flex gap-2 mb-4">${filters}</div>
    <div class="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
      <table class="w-full text-sm">${rows || '<tr><td class="p-6 text-center text-slate-500">No reports.</td></tr>'}</table>
    </div>`);

  $('panel').onclick = async (event) => {
    const t = event.target.closest('button');
    if (!t) return;
    if (t.dataset.status) {
      reportStatus = t.dataset.status;
      render();
      return;
    }
    if (!t.dataset.act) return;
    const note = prompt('Note for the record (optional):') ?? null;
    if (note === null) return;
    t.disabled = true;
    try {
      await httpsCallable(functions, 'resolveReport')({ reportId: t.dataset.id, action: t.dataset.act, note: note.trim() });
      toast('Done');
      render();
    } catch (error) {
      toast(errorText(error), true);
      t.disabled = false;
    }
  };
}

// ---------------------------------------------------------------- shell
const RENDERERS = {
  designs: renderDesigns,
  tutorials: renderTutorials,
  categories: renderCategories,
  submissions: renderSubmissions,
  reports: renderReports,
};

async function render() {
  $('tabs').innerHTML = TABS.map(([id, label]) =>
    btn(label, `data-tab="${id}"`, id === currentTab ? 'primary' : 'plain'),
  ).join('');
  setPanel('<p class="text-slate-500">Loading…</p>');
  try {
    await RENDERERS[currentTab]();
  } catch (error) {
    setPanel(`<p class="text-red-700">${esc(errorText(error))}</p>`);
  }
}

$('tabs').addEventListener('click', (event) => {
  const tab = event.target.closest('[data-tab]');
  if (!tab) return;
  currentTab = tab.dataset.tab;
  render();
});

function show(view) {
  for (const id of ['view-signin', 'view-denied', 'view-admin']) $(id).classList.toggle('hidden', id !== view);
}

$('signin-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  $('signin-error').classList.add('hidden');
  try {
    await signInWithEmailAndPassword(auth, $('signin-email').value.trim(), $('signin-password').value);
  } catch {
    $('signin-error').textContent = 'Incorrect email or password.';
    $('signin-error').classList.remove('hidden');
  }
});

$('signin-google').addEventListener('click', async () => {
  try {
    await signInWithPopup(auth, new GoogleAuthProvider());
  } catch (error) {
    if (error?.code === 'auth/popup-closed-by-user') return;
    $('signin-error').textContent =
      error?.code === 'auth/unauthorized-domain'
        ? 'This website isn’t authorised for sign-in yet. Add it in Firebase → Authentication → Settings → Authorized domains.'
        : 'Google sign-in failed. Is the Google provider enabled in Firebase Authentication?';
    $('signin-error').classList.remove('hidden');
  }
});

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    $('who').innerHTML = '';
    show('view-signin');
    return;
  }
  $('who').innerHTML = `<span class="hidden sm:inline text-[#E8D5AA]">${esc(user.email ?? '')}</span>${btn('Sign out', 'id="signout"')}`;
  $('signout').onclick = () => signOut(auth);
  // Force-refresh so a newly granted admin claim is picked up.
  const token = await getIdTokenResult(user, true);
  if (token.claims.admin !== true) {
    show('view-denied');
    return;
  }
  show('view-admin');
  render();
});
