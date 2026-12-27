// IndexedDB simples: livros (arquivo) e textos extraídos (cache)
const open = () => new Promise((res, rej) => {
  const r = indexedDB.open('folio', 1);
  r.onupgradeneeded = () => {
    r.result.createObjectStore('books', { keyPath: 'id' });
    r.result.createObjectStore('texts', { keyPath: 'id' });
  };
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});
const tx = async (store, mode, fn) => {
  const db = await open();
  return new Promise((res, rej) => {
    const t = db.transaction(store, mode), s = t.objectStore(store);
    const req = fn(s);
    t.oncomplete = () => res(req && req.result);
    t.onerror = () => rej(t.error);
  });
};
export const db = {
  put: (store, v) => tx(store, 'readwrite', s => s.put(v)),
  get: (store, id) => tx(store, 'readonly', s => s.get(id)),
  del: (store, id) => tx(store, 'readwrite', s => s.delete(id)),
  all: (store) => tx(store, 'readonly', s => s.getAll()),
};

// Preferências e progresso (pequenos) no localStorage
export const ls = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('folio:'+k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('folio:'+k, JSON.stringify(v)); } catch {} if (!/^(bk|criar|meta[A-Z]|drive|pend)/.test(k)) dispatchEvent(new CustomEvent('folio:ls', { detail: k })); },
  del(k) { try { localStorage.removeItem('folio:'+k); } catch {} dispatchEvent(new CustomEvent('folio:ls', { detail: k })); },
};
