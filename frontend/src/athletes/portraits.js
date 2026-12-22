// Portrait keys, loading and eviction. See issues 080.

import { isRecord, portraitCacheKey, portraitCacheLimit } from '../profile/storage.js'

// Prefix the unsigned base-36 hash of the serialized hand, look and body with the athlete ID so changes to names or ratings keep the same portrait.
function portraitKey(athlete) {
  const appearance = JSON.stringify([athlete.hand, athlete.look, athlete.body]);
  let hash = 2166136261;
  for (let index = 0; index < appearance.length; index++) {
    hash = Math.imul(hash ^ appearance.charCodeAt(index), 16777619);
  }
  return `${athlete.id}|${(hash >>> 0).toString(36)}`;
}
// Remove other rimlight.faces versions, then read rimlight.faces.v1 for current custom keys only, accepting data:image/ strings under 300,000 characters and tolerating storage or parse failures.
function readPortraits(customs) {
  const cache = new Map();
  try {
    for (const item of Object.keys(localStorage)) {
      if (item.startsWith("rimlight.faces.") && item !== portraitCacheKey) {
        localStorage.removeItem(item);
      }
    }
    const value = JSON.parse(localStorage.getItem(portraitCacheKey) ?? "{}");
    for (const item2 of isRecord(value) ? customs.map(portraitKey) : []) {
      const values = value[item2];
      if (typeof values == "string" && values.startsWith("data:image/") && values.length < portraitCacheLimit) {
        cache.set(item2, values);
      }
    }
  } catch {}
  return cache;
}
// Rewrite rimlight.faces.v1 from the current custom roster, omitting missing and pending images during JSON serialization and leaving the in-memory cache usable if storage rejects the write.
function savePortraits(cache, customs) {
  try {
    localStorage.setItem(portraitCacheKey, JSON.stringify(Object.fromEntries(customs.map(item => [portraitKey(item), cache.get(portraitKey(item)) || undefined]))));
  } catch {}
}

export { portraitKey, readPortraits, savePortraits }
