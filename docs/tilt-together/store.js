// Keeps the recorded phrases in this browser, so they survive a reload. They are
// not sent anywhere.

const DATABASE = "tiltTogether";
const TABLE = "phrases"; // zone name -> { samples, sampleRate }

const done = (request) => new Promise((resolve, reject) => {
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

async function table(mode) {
  const opening = indexedDB.open(DATABASE, 1);
  opening.onupgradeneeded = () => opening.result.createObjectStore(TABLE);
  const database = await done(opening);
  return database.transaction(TABLE, mode).objectStore(TABLE);
}

export async function savePhrase(zone, samples, sampleRate) {
  const store = await table("readwrite");
  await new Promise((resolve, reject) => {
    store.put({ samples, sampleRate }, zone);
    store.transaction.oncomplete = resolve;
    store.transaction.onabort = () => reject(store.transaction.error);
  });
}

// Returns [[zone name, { samples, sampleRate }], ...]
export async function loadPhrases() {
  const store = await table("readonly");
  const [names, phrases] = await Promise.all([done(store.getAllKeys()), done(store.getAll())]);
  return names.map((name, i) => [name, phrases[i]]);
}
