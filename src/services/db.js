import { CR_TO_XP } from '../constants/gameData';
import { getMonsterEnvironments } from '../utils/environmentMapper';

export const DB_NAME = 'QuickEncounterDB';
export const STORE_MONSTERS = 'monsters';
export const STORE_ITEMS = 'items';
export const STORE_SPELLS = 'spells';
export const STORE_TRANSLATIONS = 'translations';
export const STORE_BARD_AUDIO = 'bard_audio';
export const STORE_LIBRARY_DOCS = 'library_docs';
export const STORE_GALLERY_IMAGES = 'gallery_images';

let cachedDbPromise = null;

export const initDB = () => {
  if (cachedDbPromise) return cachedDbPromise;
  cachedDbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 8);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_MONSTERS)) {
        db.createObjectStore(STORE_MONSTERS, { keyPath: 'slug' });
      }
      if (!db.objectStoreNames.contains(STORE_ITEMS)) {
        db.createObjectStore(STORE_ITEMS, { keyPath: 'slug' });
      }
      if (!db.objectStoreNames.contains(STORE_SPELLS)) {
        db.createObjectStore(STORE_SPELLS, { keyPath: 'slug' });
      }
      if (!db.objectStoreNames.contains(STORE_TRANSLATIONS)) {
        db.createObjectStore(STORE_TRANSLATIONS, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_BARD_AUDIO)) {
        db.createObjectStore(STORE_BARD_AUDIO, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_LIBRARY_DOCS)) {
        db.createObjectStore(STORE_LIBRARY_DOCS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_GALLERY_IMAGES)) {
        db.createObjectStore(STORE_GALLERY_IMAGES, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onclose = () => { cachedDbPromise = null; };
      db.onversionchange = () => { db.close(); cachedDbPromise = null; };
      resolve(db);
    };
    request.onerror = () => {
      cachedDbPromise = null;
      reject(request.error);
    };
    request.onblocked = () => {
      cachedDbPromise = null;
      reject(new Error('IndexedDB upgrade blocked by another open session'));
    };
  });
  return cachedDbPromise;
};

export const saveDataToDB = async (storeName, dataList) => {
  if (!Array.isArray(dataList) || dataList.length === 0) return 0;
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite');
    const store = transaction.objectStore(storeName);
    
    let count = 0;
    dataList.forEach((rawItem, idx) => {
        if (!rawItem || typeof rawItem !== 'object') return;
        const item = { ...rawItem };

        if (storeName !== STORE_TRANSLATIONS) {
            let uniqueSlug = item.slug || item.key;
            if (!uniqueSlug) {
                const base = String(item.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
                uniqueSlug = base || `unknown-${Date.now()}-${idx}`;
            }
            item.slug = uniqueSlug;
        } else if (!item.key) {
            return;
        }
        
        if (storeName === STORE_MONSTERS) {
            if (item.xp !== undefined && item.xp !== null) {
                const rawXp = typeof item.xp === 'string' ? item.xp.replace(/\D/g, '') : item.xp;
                item.xp = parseInt(rawXp, 10) || 0;
            } 
            else if (item.challenge_rating !== undefined && item.challenge_rating !== null) {
                const cleanCR = String(item.challenge_rating).split(' ')[0];
                item.xp = CR_TO_XP[cleanCR] !== undefined ? CR_TO_XP[cleanCR] : 0;
            }
            else {
                item.xp = 0;
            }
            if (!Array.isArray(item.environments) || item.environments.length === 0) {
                item.environments = getMonsterEnvironments(item);
            }
        }

        store.put(item);
        count++;
    });

    transaction.oncomplete = () => resolve(count);
    transaction.onerror = (e) => reject(e.target?.error || new Error('IndexedDB write error'));
    transaction.onabort = (e) => reject(e.target?.error || new Error('IndexedDB transaction aborted'));
  });
};

export const getAllDataFromDB = async (storeName) => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readonly');
    const store = transaction.objectStore(storeName);
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

export const deleteDataFromDB = async (storeName, slug) => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite');
    const store = transaction.objectStore(storeName);
    const request = store.delete(slug);
    request.onsuccess = () => resolve(true);
    request.onerror = () => reject(request.error);
  });
};

export const saveAudioBlobToDB = async (id, blob, meta = {}) => {
  if (!id || !blob) throw new Error('Invalid audio id or blob');
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_BARD_AUDIO, 'readwrite');
    const store = transaction.objectStore(STORE_BARD_AUDIO);
    store.put({
      id,
      blob,
      mimeType: meta.mimeType || blob.type || 'audio/mpeg',
      size: meta.size ?? blob.size ?? 0,
      updatedAt: Date.now()
    });
    transaction.oncomplete = () => resolve(true);
    transaction.onerror = (e) => reject(e.target?.error || new Error('IndexedDB write error'));
    transaction.onabort = (e) => reject(e.target?.error || new Error('IndexedDB transaction aborted'));
  });
};

export const getAudioBlobFromDB = async (id) => {
  if (!id) return null;
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_BARD_AUDIO, 'readonly');
    const store = transaction.objectStore(STORE_BARD_AUDIO);
    const request = store.get(id);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
};

export const deleteAudioBlobFromDB = async (id) => {
  if (!id) return false;
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_BARD_AUDIO, 'readwrite');
    const store = transaction.objectStore(STORE_BARD_AUDIO);
    const request = store.delete(id);
    request.onsuccess = () => resolve(true);
    request.onerror = () => reject(request.error);
  });
};

export const savePdfBlobToDB = async (id, blob, meta = {}) => {
  if (!id || !blob) throw new Error('Invalid PDF id or blob');
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_LIBRARY_DOCS, 'readwrite');
    const store = transaction.objectStore(STORE_LIBRARY_DOCS);
    store.put({
      id,
      blob,
      mimeType: meta.mimeType || blob.type || 'application/pdf',
      size: meta.size ?? blob.size ?? 0,
      updatedAt: Date.now()
    });
    transaction.oncomplete = () => resolve(true);
    transaction.onerror = (e) => reject(e.target?.error || new Error('IndexedDB write error'));
    transaction.onabort = (e) => reject(e.target?.error || new Error('IndexedDB transaction aborted'));
  });
};

export const getPdfBlobFromDB = async (id) => {
  if (!id) return null;
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_LIBRARY_DOCS, 'readonly');
    const store = transaction.objectStore(STORE_LIBRARY_DOCS);
    const request = store.get(id);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
};

export const deletePdfBlobFromDB = async (id) => {
  if (!id) return false;
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_LIBRARY_DOCS, 'readwrite');
    const store = transaction.objectStore(STORE_LIBRARY_DOCS);
    const request = store.delete(id);
    request.onsuccess = () => resolve(true);
    request.onerror = () => reject(request.error);
  });
};

export const saveImageBlobToDB = async (id, blob, meta = {}) => {
  if (!id || !blob) throw new Error('Invalid image id or blob');
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_GALLERY_IMAGES, 'readwrite');
    const store = transaction.objectStore(STORE_GALLERY_IMAGES);
    store.put({
      id,
      blob,
      mimeType: meta.mimeType || blob.type || 'image/png',
      size: meta.size ?? blob.size ?? 0,
      updatedAt: Date.now()
    });
    transaction.oncomplete = () => resolve(true);
    transaction.onerror = (e) => reject(e.target?.error || new Error('IndexedDB write error'));
    transaction.onabort = (e) => reject(e.target?.error || new Error('IndexedDB transaction aborted'));
  });
};

export const getImageBlobFromDB = async (id) => {
  if (!id) return null;
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_GALLERY_IMAGES, 'readonly');
    const store = transaction.objectStore(STORE_GALLERY_IMAGES);
    const request = store.get(id);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
};

export const deleteImageBlobFromDB = async (id) => {
  if (!id) return false;
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_GALLERY_IMAGES, 'readwrite');
    const store = transaction.objectStore(STORE_GALLERY_IMAGES);
    const request = store.delete(id);
    request.onsuccess = () => resolve(true);
    request.onerror = () => reject(request.error);
  });
};

export const clearAllDBStores = async () => {
  const db = await initDB();
  const storeNames = [
    STORE_MONSTERS,
    STORE_ITEMS,
    STORE_SPELLS,
    STORE_TRANSLATIONS,
    STORE_BARD_AUDIO,
    STORE_LIBRARY_DOCS,
    STORE_GALLERY_IMAGES
  ].filter(name => db.objectStoreNames.contains(name));

  if (storeNames.length === 0) return true;

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeNames, 'readwrite');
    storeNames.forEach(name => {
      transaction.objectStore(name).clear();
    });
    transaction.oncomplete = () => resolve(true);
    transaction.onerror = (e) => reject(e.target?.error || new Error('Failed to clear IndexedDB'));
    transaction.onabort = (e) => reject(e.target?.error || new Error('IndexedDB clear aborted'));
  });
};
