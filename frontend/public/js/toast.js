/** Short confirmations, including ones that must survive a page change. */

const STORAGE_KEY = 'toast';
const VISIBLE_MS = 5000;
let hideTimer;

export function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => toast.classList.remove('is-visible'), VISIBLE_MS);
}

export function queueToast(message) {
  sessionStorage.setItem(STORAGE_KEY, message);
}

export function showQueuedToast() {
  const message = sessionStorage.getItem(STORAGE_KEY);
  if (!message) return;
  sessionStorage.removeItem(STORAGE_KEY);
  showToast(message);
}
