/**
 * Views, copies, shares, category opens and likes for /aiprompt/, sent to the
 * Prompt AI popularity API (backend docs/apps/POPULARITY_API.md).
 *
 * OFF until the site is built with VITE_PROMPT_AI_WEB_KEY (the Client key of a
 * "Prompt AI web" row in Admin → App Login Settings) AND the backend allows
 * POST/DELETE and the X-App-Key header from paraspur.com (config/initializers/cors.rb).
 * While off, every function here does nothing and the page shows no like button.
 *
 * Privacy: one random id per browser (localStorage "promptai:device"); the
 * server only stores it hashed. No name, login or advertising id.
 */
import { API_BASE } from './content-api.js';

const KEY = import.meta.env.VITE_PROMPT_AI_WEB_KEY || '';
const BASE = `${API_BASE}/prompt_ai`;
const DEVICE_KEY = 'promptai:device';
const LIKED_KEY = 'promptai:liked';
const BATCH = 50;

export const enabled = Boolean(KEY);

function store(key, value) {
  try {
    if (value === undefined) return localStorage.getItem(key);
    localStorage.setItem(key, value);
  } catch {
    return null; // private mode or storage blocked: work without saving
  }
  return value;
}

let device = '';
/** This browser's random id, made once and kept. '' while tracking is off. */
export function deviceId() {
  if (!enabled) return '';
  if (device) return device;
  device = store(DEVICE_KEY);
  if (!device) {
    device = crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    store(DEVICE_KEY, device);
  }
  return device;
}

// ---------------------------------------------------------------- events

const queue = [];
let timer = 0;

function send(events, keepalive = false) {
  return fetch(`${BASE}/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-App-Key': KEY },
    body: JSON.stringify({ device_id: deviceId(), platform: 'web', events }),
    keepalive,
  });
}

/** Send what is waiting, 50 at a time. Failed batches go back in the queue. */
export async function flush(keepalive = false) {
  while (queue.length) {
    const batch = queue.splice(0, BATCH);
    try {
      const res = await send(batch, keepalive);
      if (!res.ok && res.status !== 422 && res.status !== 401) throw new Error(res.status);
    } catch {
      queue.unshift(...batch);
      return;
    }
  }
}

/** Queue one event: track('view' | 'copy' | 'share', promptId) or track('open', null, categorySlug). */
export function track(type, id, category) {
  if (!enabled) return;
  queue.push({ ...(category ? { category } : { id }), type, at: new Date().toISOString() });
  if (queue.length >= BATCH) flush();
  if (!timer) timer = setInterval(() => flush(), 15000);
}

if (enabled) {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush(true);
  });
}

// ---------------------------------------------------------------- likes

let liked = null;
function likedSet() {
  if (!liked) {
    try {
      liked = new Set(JSON.parse(store(LIKED_KEY) || '[]'));
    } catch {
      liked = new Set();
    }
  }
  return liked;
}
const saveLiked = () => store(LIKED_KEY, JSON.stringify([...likedSet()]));

/** Did this browser like the prompt? Uses the server's `liked` when the item has it. */
export function isLiked(item) {
  if (!enabled) return false;
  if (typeof item.liked === 'boolean' && item.liked !== likedSet().has(item.id)) {
    item.liked ? likedSet().add(item.id) : likedSet().delete(item.id);
    saveLiked();
  }
  return likedSet().has(item.id);
}

/**
 * Like or unlike. Updates the item at once (optimistic) and then corrects the
 * count from the server's reply. Returns the new liked state.
 */
export async function toggleLike(item) {
  const on = !isLiked(item);
  const stats = (item.stats ||= {});
  on ? likedSet().add(item.id) : likedSet().delete(item.id);
  saveLiked();
  item.liked = on;
  stats.likes = Math.max(0, (stats.likes || 0) + (on ? 1 : -1));
  try {
    const res = await fetch(`${BASE}/prompts/${encodeURIComponent(item.id)}/like`, {
      method: on ? 'POST' : 'DELETE',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-App-Key': KEY },
      body: JSON.stringify({ device_id: deviceId() }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data && typeof data.likes === 'number') stats.likes = data.likes;
  } catch {
    // Offline: keep the local state; the next like/unlike will sync it.
  }
  return on;
}
