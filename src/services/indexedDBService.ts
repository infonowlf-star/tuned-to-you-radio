/**
 * IndexedDB service for offline song storage.
 * Stores audio blobs + metadata for offline playback.
 */

const DB_NAME = "tunestream_db";
const DB_VERSION = 2;
const STORE_SONGS = "songs";
const STORE_NAME = STORE_SONGS;
const STORE_PREFS = "prefs";
const STORE_PLAYLISTS = "playlists";
const STORE_LIKES = "likes";
const STORE_HISTORY = "history";
const CACHED_METADATA_PREFIX = "__cached_metadata__:";
type LocalStoreName = typeof STORE_SONGS | typeof STORE_PREFS | typeof STORE_PLAYLISTS | typeof STORE_LIKES | typeof STORE_HISTORY;

export interface OfflineSong {
  id: string;
  title: string;
  artist: string;
  album: string;
  artwork: string;
  duration: number;
  blob: Blob;
  downloadedAt: number;
  size: number;
  youtubeId?: string;
  localUri?: string;
  /** Album or playlist grouping key */
  groupKey?: string;
  groupType?: "album" | "playlist";
  groupName?: string;
}

export interface DevicePreference {
  key: string;
  displayName?: string;
  favoriteGenres?: string[];
  selectedArtists?: string[];
  avatarImageData?: string;
  value?: unknown;
}

export interface DevicePlaylist {
  id: string;
  name: string;
  trackIds: string[];
  createdAt?: number;
  updatedAt?: number;
}

export interface DeviceLike {
  id: string;
  trackId: string;
  likedAt?: number;
  track?: unknown;
}

export interface DeviceHistoryRecord {
  id: string;
  trackId: string;
  playedAt: number;
  playCount?: number;
  skipCount?: number;
  track?: unknown;
}

export interface CachedSongMetadata {
  id: string;
  title: string;
  artist: string;
  album?: string;
  artwork?: string;
  duration?: number;
  youtubeId?: string;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex("artist", "artist", { unique: false });
        store.createIndex("album", "album", { unique: false });
        store.createIndex("groupKey", "groupKey", { unique: false });
        store.createIndex("downloadedAt", "downloadedAt", { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_PREFS)) db.createObjectStore(STORE_PREFS, { keyPath: "key" });
      if (!db.objectStoreNames.contains(STORE_PLAYLISTS)) db.createObjectStore(STORE_PLAYLISTS, { keyPath: "id" });
      if (!db.objectStoreNames.contains(STORE_LIKES)) db.createObjectStore(STORE_LIKES, { keyPath: "id" });
      if (!db.objectStoreNames.contains(STORE_HISTORY)) db.createObjectStore(STORE_HISTORY, { keyPath: "id" });
    };
  });
}

function getRecord<T>(storeName: LocalStoreName, key: string): Promise<T | undefined> {
  return openDB().then((db) => new Promise((resolve, reject) => {
    const request = db.transaction(storeName, "readonly").objectStore(storeName).get(key);
    request.onsuccess = () => resolve(request.result as T | undefined);
    request.onerror = () => reject(request.error);
  }));
}

function getAllRecords<T>(storeName: LocalStoreName): Promise<T[]> {
  return openDB().then((db) => new Promise((resolve, reject) => {
    const request = db.transaction(storeName, "readonly").objectStore(storeName).getAll();
    request.onsuccess = () => resolve(request.result as T[]);
    request.onerror = () => reject(request.error);
  }));
}

function putRecord<T>(storeName: LocalStoreName, value: T): Promise<void> {
  return openDB().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  }));
}

function deleteRecord(storeName: LocalStoreName, key: string): Promise<void> {
  return openDB().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  }));
}

export const getDevicePreference = (key: string) => getRecord<DevicePreference>(STORE_PREFS, key);
export const putDevicePreference = (preference: DevicePreference) => putRecord(STORE_PREFS, preference);
export const deleteDevicePreference = (key: string) => deleteRecord(STORE_PREFS, key);
export const getAllDevicePreferences = () => getAllRecords<DevicePreference>(STORE_PREFS);

export const getLocalPlaylist = (id: string) => getRecord<DevicePlaylist>(STORE_PLAYLISTS, id);
export const putLocalPlaylist = (playlist: DevicePlaylist) => putRecord(STORE_PLAYLISTS, playlist);
export const deleteLocalPlaylist = (id: string) => deleteRecord(STORE_PLAYLISTS, id);
export const getAllLocalPlaylists = () => getAllRecords<DevicePlaylist>(STORE_PLAYLISTS);

export const getLocalLike = (id: string) => getRecord<DeviceLike>(STORE_LIKES, id);
export const putLocalLike = (like: DeviceLike) => putRecord(STORE_LIKES, like);
export const deleteLocalLike = (id: string) => deleteRecord(STORE_LIKES, id);
export const getAllLocalLikes = () => getAllRecords<DeviceLike>(STORE_LIKES);

export const getLocalHistoryRecord = (id: string) => getRecord<DeviceHistoryRecord>(STORE_HISTORY, id);
export const putLocalHistoryRecord = (record: DeviceHistoryRecord) => putRecord(STORE_HISTORY, record);
export const deleteLocalHistoryRecord = (id: string) => deleteRecord(STORE_HISTORY, id);
export const getAllLocalHistory = () => getAllRecords<DeviceHistoryRecord>(STORE_HISTORY);

type StoredCachedSongMetadata = CachedSongMetadata & { id: string; trackId: string };
export async function getCachedSongMetadata(id: string): Promise<CachedSongMetadata | undefined> {
  const stored = await getRecord<StoredCachedSongMetadata>(STORE_SONGS, `${CACHED_METADATA_PREFIX}${id}`);
  if (!stored) return undefined;
  return { ...stored, id: stored.trackId };
}

export function putCachedSongMetadata(song: CachedSongMetadata): Promise<void> {
  return putRecord<StoredCachedSongMetadata>(STORE_SONGS, {
    ...song,
    id: `${CACHED_METADATA_PREFIX}${song.id}`,
    trackId: song.id,
  });
}

export const deleteCachedSongMetadata = (id: string) => deleteRecord(STORE_SONGS, `${CACHED_METADATA_PREFIX}${id}`);

export async function getAllCachedSongMetadata(): Promise<CachedSongMetadata[]> {
  const all = await getAllRecords<StoredCachedSongMetadata>(STORE_SONGS);
  return all
    .filter((song) => song.id.startsWith(CACHED_METADATA_PREFIX))
    .map((song) => ({ ...song, id: song.trackId }));
}

/* ---- fast, synchronous "is it downloaded?" index for the UI ---- */

const INDEX_KEY = "tunestream_downloaded_ids_v1";
export const DOWNLOADS_CHANGED = "downloads-changed";

function readIndex(): string[] {
  try {
    const raw = localStorage.getItem(INDEX_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch { return []; }
}

function writeIndex(ids: string[]) {
  try { localStorage.setItem(INDEX_KEY, JSON.stringify(ids)); } catch { /* quota */ }
  window.dispatchEvent(new Event(DOWNLOADS_CHANGED));
}

/** Synchronous check backed by a localStorage mirror of the IndexedDB keys. */
export function isDownloadedSync(id: string): boolean {
  return readIndex().includes(id);
}

export function getDownloadedIds(): string[] {
  return readIndex();
}

/** Rebuild the mirror from IndexedDB (call once at startup). */
export async function syncDownloadIndex(): Promise<void> {
  try {
    const all = await getAllSongs();
    writeIndex(all.map((s) => s.id));
  } catch { /* ignore */ }
}

export async function saveSong(song: OfflineSong): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(song);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  const ids = readIndex();
  if (!ids.includes(song.id)) writeIndex([...ids, song.id]);
  else window.dispatchEvent(new Event(DOWNLOADS_CHANGED));
}


export async function getSong(id: string): Promise<OfflineSong | undefined> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => {
      const song = req.result as OfflineSong | undefined;
      resolve(song && !song.id.startsWith(CACHED_METADATA_PREFIX) ? song : undefined);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function getAllSongs(): Promise<OfflineSong[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteSong(id: string): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  const { deleteAudioFromPhone } = await import("./localAudioFileService");
  await deleteAudioFromPhone(id);
  writeIndex(readIndex().filter((x) => x !== id));
}

export async function isSongDownloaded(id: string): Promise<boolean> {
  const song = await getSong(id);
  return !!song;
}

export async function getStorageUsage(): Promise<{ used: number; quota: number }> {
  if (navigator.storage && navigator.storage.estimate) {
    const est = await navigator.storage.estimate();
    return { used: est.usage || 0, quota: est.quota || 0 };
  }
  return { used: 0, quota: Infinity };
}

/** Play a downloaded song by creating an object URL from its blob */
export function createPlaybackUrl(blob: Blob): string {
  return URL.createObjectURL(blob);
}

/** Get songs grouped by album/playlist */
export async function getSongsByGroup(groupKey: string): Promise<OfflineSong[]> {
  const all = await getAllSongs();
  return all.filter(s => s.groupKey === groupKey);
}

/** Get all unique groups (albums/playlists that have been downloaded) */
export async function getDownloadedGroups(): Promise<Array<{ key: string; name: string; type: string; artwork: string; count: number }>> {
  const all = await getAllSongs();
  const groups = new Map<string, { name: string; type: string; artwork: string; count: number }>();
  for (const song of all) {
    if (song.groupKey && song.groupName) {
      const existing = groups.get(song.groupKey);
      if (existing) {
        existing.count++;
      } else {
        groups.set(song.groupKey, { name: song.groupName, type: song.groupType || "album", artwork: song.artwork, count: 1 });
      }
    }
  }
  return Array.from(groups.entries()).map(([key, v]) => ({ key, ...v }));
}
