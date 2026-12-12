// Изображения проекта в браузере (IndexedDB): в localStorage они не помещаются.
// В ответах хранится только описание файла { id, name, type, size }, сами данные — здесь.

const DB = 'homewood';
const STORE = 'images';
let dbPromise;

function db() {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function tx(mode, fn) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const t = d.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    t.oncomplete = () => resolve(req?.result);
    t.onerror = () => reject(t.error);
  });
}

export const putImage = (id, blob) => tx('readwrite', (s) => s.put(blob, id));
export const getImage = (id) => tx('readonly', (s) => s.get(id));
export const deleteImage = (id) => tx('readwrite', (s) => s.delete(id));
export const clearImages = () => tx('readwrite', (s) => s.clear());

// Ссылки blob: для показа, по одной на изображение
const urls = new Map();
export async function imageUrl(id) {
  if (!urls.has(id)) {
    const blob = await getImage(id);
    if (!blob) return null;
    urls.set(id, URL.createObjectURL(blob));
  }
  return urls.get(id);
}
export function forgetUrl(id) {
  if (urls.has(id)) URL.revokeObjectURL(urls.get(id));
  urls.delete(id);
}
export function forgetAllUrls() {
  for (const id of [...urls.keys()]) forgetUrl(id);
}

export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}
