/**
 * Firebase (JS SDK) for the paraspur.com mehndi pages.
 *
 * This is the SAME project and database as the Mehendi mobile app. The values
 * below are public web-app identifiers, not secrets: access is controlled by
 * firestore.rules and the `admin` custom claim, never by this file.
 *
 * Optional: register a dedicated web app ("Paraspur Mehndi") in the Firebase
 * console and paste its config here.
 */
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';

export const firebaseApp = initializeApp({
  apiKey: 'AIzaSyCt91wo6NgyA2zLry4dJYWnN8DCv-h9G3c',
  authDomain: 'pinpong-a946c.firebaseapp.com',
  projectId: 'pinpong-a946c',
  storageBucket: 'pinpong-a946c.firebasestorage.app',
  messagingSenderId: '788509639802',
  appId: '1:788509639802:web:3f2d88f065892c2b4027c3',
});

export const db = getFirestore(firebaseApp);
export const auth = getAuth(firebaseApp);
/** Must match FUNCTIONS_REGION used when deploying firebase/functions. */
export const functions = getFunctions(firebaseApp, 'asia-south1');

/** Escapes text before it goes into innerHTML (titles come from user submissions). */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

/** Only allow https URLs into src/href attributes. */
export function safeUrl(value) {
  return typeof value === 'string' && /^https:\/\//.test(value) ? esc(value) : '';
}

/** Same keyword rules as the app (utils/keywords.ts), so search matches. */
const STOP_WORDS = new Set(['a', 'an', 'and', 'the', 'of', 'for', 'with', 'in', 'on', 'to', 'by']);
function words(input) {
  return String(input ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}
export function buildKeywords(...parts) {
  const keywords = new Set();
  for (const word of words(parts.filter(Boolean).join(' '))) {
    for (let i = 2; i <= Math.min(word.length, 15); i++) keywords.add(word.slice(0, i));
    if (keywords.size >= 80) break;
  }
  return [...keywords].slice(0, 80);
}
export function searchTokenFor(input) {
  const list = words(input);
  if (!list.length) return null;
  return list.reduce((a, b) => (b.length > a.length ? b : a)).slice(0, 15);
}

/** Accepts a YouTube URL or a bare 11-character id. */
export function parseYouTubeId(input) {
  const value = String(input ?? '').trim();
  if (/^[\w-]{11}$/.test(value)) return value;
  const match = value.match(/(?:youtu\.be\/|v=|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/);
  return match ? match[1] : null;
}
